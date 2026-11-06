import {enumValue,schedule,text} from '@/app/lib/validation';
import {gatewayBase,gatewayJson} from '@/app/lib/gateway';
import {requireSocialCapability} from '@/app/lib/socialGateway';
import {operationKey,reserveOperation,replayOperation,finishOperation,OperationResponse,type Operation,fingerprintBytes} from '@/app/lib/operations';
import {OwnershipError} from '@/app/lib/auth/ownership';
import { NextRequest, NextResponse } from 'next/server';
import { gatewayHeaders } from '@/app/lib/gatewayHeaders';
import { requireUser, requireOwnedFacebookPage, requireOwnedTemplateItem, ownershipErrorResponse } from '@/app/lib/auth/ownership';
import { ActionType } from '@/app/lib/credits';


export async function POST(request: NextRequest) {
  let accounting:{userId:string;key:string;operation:Operation}|null=null;
  let submitted=false;
  try {
    const context = await requireUser();
    const { user, sql } = context;
    const userId = user.id;
    const incomingFormData = await request.formData();

    const pageId = incomingFormData.get('page_id') as string;
    const message = incomingFormData.get('message') as string;
    const scheduledPublishTimeRaw = incomingFormData.get('scheduled_publish_time') as string | null;
    const buttonType = incomingFormData.get('button_type') as string | null;
    const buttonLink = incomingFormData.get('button_link') as string | null;
    const destination = (incomingFormData.get('destination') as string) || 'facebook';
    const postType = (incomingFormData.get('post_type') as string) || 'post';
    const title = (incomingFormData.get('title') as string) || null;
    const templateId = (incomingFormData.get('template_id') as string) || null;
    const contentItemId = (incomingFormData.get('content_item_id') as string) || null;
    const mediaFile = incomingFormData.get('media') as File | null;

    if (!pageId) {
      return NextResponse.json({ error: 'Page ID is required' }, { status: 400 });
    }
    if (!message && (!mediaFile || mediaFile.size === 0)) {
      return NextResponse.json({ error: 'Post message or media is required' }, { status: 400 });
    }

    text(pageId,'Page ID');
    if(incomingFormData.has('message')&&typeof incomingFormData.get('message')!=='string')throw new OwnershipError('Invalid message.',400);
    enumValue(destination,['facebook','instagram','both'] as const,'destination');
    enumValue(postType,['post','photo','video','reel'] as const,'post type');
    if(buttonType)enumValue(buttonType,['NONE','LEARN_MORE','SHOP_NOW','SIGN_UP','BOOK_NOW','CONTACT_US','MESSAGE_PAGE'] as const,'button');
    if(buttonLink){let url;try{url=new URL(buttonLink);}catch{throw new OwnershipError('Invalid button link.',400);}if(!['http:','https:'].includes(url.protocol))throw new OwnershipError('Invalid button link.',400);}
    if(mediaFile&&!(mediaFile instanceof File))throw new OwnershipError('Invalid media file.',400);
    if(mediaFile?.size&&!['image/jpeg','image/png','image/gif','image/webp','video/mp4','video/quicktime','video/avi','video/x-matroska','video/webm'].includes(mediaFile.type))throw new OwnershipError('Unsupported media type.',400);
    if(postType!=='post'&&!mediaFile?.size)throw new OwnershipError('Selected post type requires an attached file.',400);
    if(postType==='photo'&&mediaFile&&!mediaFile.type.startsWith('image/'))throw new OwnershipError('Photo posts require an image.',400);
    if(['video','reel'].includes(postType)&&mediaFile&&!mediaFile.type.startsWith('video/'))throw new OwnershipError('Video posts require a video.',400);
    await requireOwnedFacebookPage(context, pageId);
    if (templateId || contentItemId) await requireOwnedTemplateItem(context, templateId, contentItemId);

    const isFullAutomation =
      incomingFormData.get('is_full_automation') === 'true' ||
      incomingFormData.get('workflow') === 'full_automation';
    const creditAction: ActionType = isFullAutomation ? 'full_automation' : 'social_schedule';

    const scheduledTimestamp=schedule(scheduledPublishTimeRaw);
    await requireSocialCapability(destination,postType);
    const key=operationKey(request);
    const mediaHash=mediaFile?.size?fingerprintBytes(await mediaFile.arrayBuffer()):null;
    const operation=await reserveOperation(userId,key,{pageId,message,scheduledTimestamp,buttonType,buttonLink,destination,postType,title,templateId,contentItemId,mediaHash},creditAction,isFullAutomation?5:1);
    const saved=operation.replayed&&operation.state==='submitted'&&typeof operation.result?.post_id==='string'?operation.result:null;
    if(!saved){const replay=replayOperation(operation);if(replay)return replay;}
    accounting={userId,key,operation};
    // Prepare outbound FormData to FastAPI (port 8000)
    const apiUrl = gatewayBase();
    const forwardFormData = new FormData();
    forwardFormData.append('page_id', pageId);
    forwardFormData.append('message', message || '');
    forwardFormData.append('destination',destination);
    forwardFormData.append('post_type',postType);
    if(title)forwardFormData.append('title',title);
    forwardFormData.append('operation_id',key);

    if (scheduledTimestamp) {
      forwardFormData.append('scheduled_publish_time', scheduledTimestamp.toString());
    }
    if (buttonType) {
      forwardFormData.append('button_type', buttonType);
    }
    if (buttonLink) {
      forwardFormData.append('button_link', buttonLink);
    }
    if (mediaFile && mediaFile.size > 0) {
      forwardFormData.append('media', mediaFile, mediaFile.name);
    }

    submitted=true;
    const fastApiResponse = saved ? Response.json({...saved,status:'success'}) : await fetch(`${apiUrl}/api/v1/facebook/post-pages`, {
      method: 'POST',
      headers: gatewayHeaders(),
      body: forwardFormData,signal:AbortSignal.any([request.signal,AbortSignal.timeout(300000)]),
    });

    if(!fastApiResponse.ok&&fastApiResponse.status>=400&&fastApiResponse.status<500){
      await finishOperation(userId,key,'rejected',{error:'Publishing was rejected by the connected service.'},fastApiResponse.status);accounting=null;
    }
    const responseData=await gatewayJson(fastApiResponse);
    if(responseData.status!=='success'||typeof responseData.post_id!=='string')throw new OwnershipError('Publishing result could not be confirmed. Check your queue.',502);
    await finishOperation(userId,key,'submitted',{status:'processing',post_id:responseData.post_id,operationId:key,remaining_credits:operation.balance??null},202);
    operation.state='submitted';
    // Post succeeded on FastAPI & Facebook. Now record in Neon DB scheduled_posts!
    if (sql) {
      // Look up page name
      const pageRows = await sql`
        SELECT page_name FROM facebook_pages WHERE user_id = ${userId} AND page_id = ${pageId} LIMIT 1
      `;
      const pageName = pageRows.length > 0 ? pageRows[0].page_name : 'Connected Page';

      const postId = 'post_'+key;
      const status = scheduledTimestamp ? 'scheduled' : 'published';
      const scheduledDate = scheduledTimestamp ? new Date(scheduledTimestamp * 1000).toISOString() : null;

      await sql`
        INSERT INTO scheduled_posts (
          id, user_id, page_id, page_name, destination, post_type,
          title, message, scheduled_publish_time, status, fb_post_id,
          template_id, content_item_id, created_at, updated_at
        ) VALUES (
          ${postId}, ${userId}, ${pageId}, ${pageName}, ${destination}, ${postType},
          ${title}, ${message || ''}, ${scheduledDate}, ${status}, ${responseData.post_id || null},
          ${templateId}, ${contentItemId}, NOW(), NOW()
        ) ON CONFLICT(id) DO UPDATE SET updated_at=NOW() WHERE scheduled_posts.user_id=EXCLUDED.user_id
      `;
    }

    const remainingCredits=operation.balance??null;
    const result={
      status: 'success',
      post_id: responseData.post_id,
      scheduled: Boolean(scheduledTimestamp),
      remaining_credits: remainingCredits,
      message: scheduledTimestamp
        ? 'Post scheduled successfully on Facebook & registered in database.'
        : 'Post published successfully.',
    };
    await finishOperation(userId,key,'completed',result);
    return NextResponse.json(result);
  } catch (error) {
    if(error instanceof OperationResponse)return error.response;
    if(accounting&&accounting.operation.state!=='submitted')await finishOperation(accounting.userId,accounting.key,submitted?'uncertain':'rejected',{error:'Publishing could not be confirmed. Check your queue.'},503).catch(()=>{});
    console.error('Error in /api/facebook/post-pages:', error);
    return ownershipErrorResponse(error);
  }
}
