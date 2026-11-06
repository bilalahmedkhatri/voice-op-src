import {gatewayFetch,gatewayJson} from './gateway';
import {OwnershipError} from './auth/ownership';
export async function generationProvider(model:string, supplied:string|undefined, voice:string) {
  const data=await gatewayJson(await gatewayFetch('/api/v1/audio/models'));
  const selected=Array.isArray(data.models)?data.models.find((entry:Record<string,unknown>)=>entry.name===model&&!entry.is_local):null;
  if(!selected||typeof selected.provider!=='string')throw new OwnershipError('Selected model is unavailable.',400);
  if(supplied&&selected.provider.toLowerCase()!==supplied.toLowerCase())throw new OwnershipError('Model and provider do not match.',400);
  const query=new URLSearchParams({model,search:voice,limit:'100',offset:'0'});
  const voices=await gatewayJson(await gatewayFetch('/api/v1/audio/voices?'+query));
  if(!Array.isArray(voices.voices)||!voices.voices.some((entry:Record<string,unknown>)=>entry.name===voice)){
    throw new OwnershipError('Selected voice does not belong to this model.',400);
  }
  return selected.provider as string;
}
