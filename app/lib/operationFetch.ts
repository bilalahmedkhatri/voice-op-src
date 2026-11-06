'use client';
import {ownerFetch, ownerDrafts} from './ownerStorage';

export async function operationFetch(url: string, init: RequestInit) {
  const body = init.body;
  let signature: string;
  if (body instanceof FormData) {
    const entries = await Promise.all([...body.entries()].map(async ([key,value]) => [key,
      typeof value === 'string' ? value : [value.name,value.type,value.size,
        Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await value.arrayBuffer()))).join(',')]]));
    signature = JSON.stringify(entries);
  } else signature = String(body || '');
  const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(url+signature));
  const storageKey = 'submission:'+Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  let key = ownerDrafts.getItem(storageKey);
  if (!key) { key=crypto.randomUUID(); ownerDrafts.setItem(storageKey,key); }
  const response = await ownerFetch(url,{...init,headers:{...Object.fromEntries(new Headers(init.headers)),'Idempotency-Key':key}});
  if (response.ok || (response.status>=400 && response.status<500 && response.status!==409)) ownerDrafts.removeItem(storageKey);
  return response;
}
