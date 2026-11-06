import {jsonObject, text as validateText, parameters} from '@/app/lib/validation';
import {gatewayBase} from '@/app/lib/gateway';
import {generationProvider} from '@/app/lib/generationCatalog';
import {operationKey,reserveOperation,replayOperation,finishOperation,OperationResponse,type Operation} from '@/app/lib/operations';
import { NextRequest, NextResponse } from 'next/server';
import { gatewayHeaders } from '@/app/lib/gatewayHeaders';
import { formatErrorMessage } from '@/app/lib/errorUtils';
import { isDatabaseEnabled } from '@/app/lib/config';
import { ActionType } from '@/app/lib/credits';
import { calculateVoiceCost } from '@/app/lib/pricing';
import { requireUser, requireOwnedTemplateItem, OwnershipError } from '@/app/lib/auth/ownership';
import { getGuestOwner, issueGuestJobToken } from '@/app/lib/auth/guestOwner';
import { linkOwnedAudioJob } from '@/app/lib/audioJobLinks';
import { audioMetadata } from '@/app/lib/audioMetadata';

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let accounting: {userId:string;key:string;operation:Operation}|null=null;
  let submissionStarted=false;
  let accepted=false;
  let replayData: Record<string,unknown>|null=null;

  try {
    const body = await jsonObject(request);
    const {
      text,
      voice_id,
      voice,
      model_id,
      modelId,
      provider,
      options = {},
      speed,
      pitch,
      volume,
      tone,
      temperature,
      top_p,
      repetition_penalty,
      lang = 'en-us'
    } = body;

    validateText(model_id||modelId,'Model ID');
    validateText(voice_id||voice,'Voice ID');
    if(provider!==undefined)validateText(provider,'Provider');
    parameters(options);
    if(body.extra_params!==undefined)parameters(body.extra_params);
    for(const [key,value] of Object.entries({speed,pitch,volume,temperature,top_p,repetition_penalty})) {
      if(value!==undefined&&(typeof value!=='number'||!Number.isFinite(value)))throw new OwnershipError('Invalid '+key,400);
    }
    if(tone!==undefined)validateText(tone,'Tone');
    validateText(lang,'Language');
    const targetVoiceId = validateText(voice_id || voice,'Voice ID');
    const targetModelId = validateText(model_id || modelId,'Model ID');
    const suppliedProvider = provider ? validateText(provider,'Provider') : undefined;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json(
        { error: 'Text is required and must not be empty.' },
        { status: 400 }
      );
    }

    if (!targetModelId || typeof targetModelId !== 'string') {
      return NextResponse.json(
        { error: 'Model ID is required and must be a string.' },
        { status: 400 }
      );
    }

    if (targetModelId.trim().toLowerCase() === 'kokoro-v1.0-local') {
      return NextResponse.json(
        { error: 'This voice model is currently unavailable.' },
        { status: 400 }
      );
    }

    // Check DB User & Quota if logged in
    const context = isDatabaseEnabled() ? await requireUser() : null;
    const user = context?.user ?? null;
    const sql = context?.sql ?? null;
    const guestOwner = context ? null : await getGuestOwner(true);
    if (guestOwner) issueGuestJobToken(guestOwner, 'configuration-check');
    operationKey(request);
    const templateId = body.templateId ? validateText(body.templateId,'Template ID') : undefined;
    const itemId = body.itemId ? validateText(body.itemId,'Item ID') : undefined;
    if (templateId || itemId) {
      if (!context) throw new OwnershipError('Sign in to attach audio to a template.', 401);
      await requireOwnedTemplateItem(context, templateId, itemId);
    }
    const targetProvider = await generationProvider(targetModelId,suppliedProvider,targetVoiceId);

    // Determine credit action type: ElevenLabs = premium (4 credits), Gemini/Fish = standard (2 credits)
    const isElevenLabs = targetModelId.toLowerCase().includes('elevenlabs') || targetProvider?.toLowerCase().includes('eleven');
    const creditAction: ActionType = isElevenLabs ? 'premium_voiceover' : 'standard_voiceover';

    const calculatedCost = calculateVoiceCost(text.length, targetModelId, targetProvider);

    if(user){
      const key=operationKey(request);
      const operation=await reserveOperation(user.id,key,body,creditAction,calculatedCost,text.length);
      if(operation.replayed&&operation.state==='submitted'&&typeof operation.result?.job_id==='string')replayData=operation.result;
      else {const replay=replayOperation(operation);if(replay)return replay;}
      accounting={userId:user.id,key,operation};
    }
    // Combine any top-level option props into options dict
    const mergedOptions: Record<string,unknown> = {
      ...parameters(options),
      ...(speed !== undefined ? { speed } : {}),
      ...(pitch !== undefined ? { pitch } : {}),
      ...(volume !== undefined ? { volume } : {}),
      ...(tone !== undefined ? { tone } : {}),
      ...(temperature !== undefined ? { temperature } : {}),
      ...(top_p !== undefined ? { top_p } : {}),
      ...(repetition_penalty !== undefined ? { repetition_penalty } : {}),
    };

    // Collect extra parameters only if adjusted by user
    const extraParams: Record<string, unknown> = {};
    if (mergedOptions.pitch !== undefined && mergedOptions.pitch !== 1.0) extraParams.pitch = mergedOptions.pitch;
    if (mergedOptions.volume !== undefined && mergedOptions.volume !== 1.0) extraParams.volume = mergedOptions.volume;
    if (mergedOptions.speed !== undefined && mergedOptions.speed !== 1.0) extraParams.speed = mergedOptions.speed;
    if (mergedOptions.emotion) extraParams.emotion = mergedOptions.emotion;
    if (mergedOptions.background_noise !== undefined) extraParams.background_noise = mergedOptions.background_noise;
    if (body.extra_params && typeof body.extra_params === 'object') {
      Object.assign(extraParams, body.extra_params);
    }

    // Forward to dynamic API (6 core fields guaranteed)
    const apiUrl = gatewayBase();
    const payload: Record<string, unknown> = {
      title: body.title || "Voiceover Script",
      text: text,
      provider: targetProvider,
      model: targetModelId,
      voice: targetVoiceId,
      lang: lang,
    };

    if (Object.keys(extraParams).length > 0) {
      payload.extra_params = extraParams;
    }

    let response: Response;
    try {
      submissionStarted=true;
      response = replayData ? Response.json(replayData) : await fetch(`${apiUrl}/api/v1/audio/tts`, {
        method: 'POST',
        headers: gatewayHeaders({ 'Content-Type': 'application/json', 'Idempotency-Key': operationKey(request),
          'X-External-User-ID': user?.id || guestOwner || '' }),
        body: JSON.stringify(payload), signal: AbortSignal.any([request.signal,AbortSignal.timeout(60000)]),
      });
    } catch {
      throw new Error(`Unable to reach backend API at ${apiUrl}. Please ensure the backend server is running.`);
    }

    if (!response.ok) {
      const raw=await response.text();
      let errorMessage='Voice service could not complete this request.';
      try{errorMessage=formatErrorMessage(JSON.parse(raw));}catch{}
      const status=response.status===429?429:response.status>=500?502:response.status;
      if(accounting&&response.status>=400&&response.status<500){
        await finishOperation(accounting.userId,accounting.key,'rejected',{error:errorMessage},status);accounting=null;
      }
      throw new OwnershipError(errorMessage,status);
    }

    // Read audio data and convert to base64 data URI to match existing UI expectations
    const arrayBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'audio/wav';
    
    // Some endpoints may return JSON with a URL or job_id
    if (contentType.includes('application/json')) {
      const data = JSON.parse(Buffer.from(arrayBuffer).toString('utf-8'));
      
      const jobId = data.job_id || data.task_id;
      if (typeof jobId !== 'string' || !jobId) throw new OwnershipError('Invalid generation response.', 502);
      if(accounting){
        await finishOperation(accounting.userId,accounting.key,'submitted',{...data,remaining_credits:accounting.operation.balance??replayData?.remaining_credits??null});
        accepted=true;
      }
      if (context && sql && user) {
        const rows = await sql`INSERT INTO generation_history
          (id, user_id, prompt_text, model_id, model_name, voice_id, voice_name, audio_url, parameters, created_at)
          VALUES (${jobId}, ${user.id}, ${text}, ${targetModelId}, ${targetModelId},
            ${targetVoiceId}, ${targetVoiceId}, NULL, ${JSON.stringify({ ...mergedOptions, server_owned_job: true })}::jsonb, NOW())
          ON CONFLICT(id) DO UPDATE SET id=EXCLUDED.id WHERE generation_history.user_id=EXCLUDED.user_id
          RETURNING *`;
        if(!rows.length)throw new OwnershipError('Unable to register this audio job.',503);
        if (templateId && itemId) await linkOwnedAudioJob(context, templateId, itemId, rows[0]);
      }

      const asyncRemainingCredits=accounting?.operation.balance??null;
      const result={
        ...data,
        job_token: guestOwner ? issueGuestJobToken(guestOwner, jobId) : undefined,
        remaining_credits: asyncRemainingCredits,
      };
      if(accounting)await finishOperation(accounting.userId,accounting.key,'submitted',result);
      return NextResponse.json(result);
    }

    const base64Audio = Buffer.from(arrayBuffer).toString('base64');
    const metadata = audioMetadata(new Uint8Array(arrayBuffer));
    const audioUrl = `data:${contentType};base64,${base64Audio}`;

    const id = `${user ? 'gh' : 'vo'}_${crypto.randomUUID().replace(/-/g, '')}`;
    const elapsedSeconds = Math.round(((Date.now() - startTime) / 1000) * 10) / 10;
    const remainingCredits=accounting?.operation.balance??null;

    // Save record to DB for authenticated user
    if (user && sql) {
      try {
        const historyId = id;
        const saved = await sql`
          INSERT INTO generation_history (
            id, user_id, prompt_text, model_id, model_name, voice_id, voice_name, audio_url, duration_sec, generation_time_sec, parameters, created_at
          )
          VALUES (
            ${historyId},
            ${user.id},
            ${text},
            ${targetModelId},
            ${targetModelId},
            ${targetVoiceId},
            ${targetVoiceId},
            ${audioUrl},
            ${metadata.duration_sec},
            ${elapsedSeconds},
            ${JSON.stringify({ ...mergedOptions, size_bytes: metadata.size_bytes })},
            NOW()
          ) RETURNING *
        `;
        if (context && templateId && itemId) await linkOwnedAudioJob(context, templateId, itemId, saved[0]);

      } catch (dbError) {
        console.error('Failed to log generation history or deduct credits in DB:', dbError);
        throw new OwnershipError('Unable to save your voiceover. Please check your history before retrying.', 500);
      }
    }

    const result={
      id: id,
      audio_url: audioUrl,
      voice_name: targetVoiceId,
      duration_seconds: metadata.duration_sec,
      size_bytes: metadata.size_bytes,
      generation_time_sec: elapsedSeconds,
      file_size: arrayBuffer.byteLength,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      remaining_uses: 999,
      remaining_credits: remainingCredits,
      reset_at: null,
      model_id: targetModelId,
    };
    if(accounting)await finishOperation(accounting.userId,accounting.key,'completed',result);
    return NextResponse.json(result);
  } catch (error) {
    if(error instanceof OperationResponse)return error.response;
    if(accounting&&!accepted){
      await finishOperation(accounting.userId,accounting.key,submissionStarted?'uncertain':'rejected',
        {error:'Unable to confirm this operation. Check your history before retrying.'},503).catch(()=>{});
    }
    const errorMsg = formatErrorMessage(error);
    return NextResponse.json(
      { error: errorMsg },
      { status: error instanceof OwnershipError ? error.status : 500 }
    );
  }
}
