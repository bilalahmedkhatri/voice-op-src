import { OwnershipError } from './auth/ownership';
import { gatewayHeaders } from './gatewayHeaders';

export function gatewayBase() {
  const raw = process.env.VOICEOVER_API_URL?.trim();
  if (!raw && process.env.NODE_ENV === 'production') throw new OwnershipError('Voice service is not configured.', 503);
  const url = new URL(raw || 'http://localhost:8000');
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) throw new OwnershipError('Invalid voice service configuration.', 503);
  return url.href.replace(/\/$/, '');
}
export async function gatewayFetch(path: string, init: RequestInit = {}) {
  return fetch(`${gatewayBase()}${path}`, {
    ...init, headers: {...gatewayHeaders(), ...Object.fromEntries(new Headers(init.headers))},
    cache: 'no-store', signal: init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(60000)]) : AbortSignal.timeout(60000),
  });
}
export async function gatewayJson(response: Response) {
  const raw = await response.text();
  let data: Record<string, unknown>;
  try { data = JSON.parse(raw); } catch { throw new OwnershipError('Voice service returned an invalid response.', 502); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new OwnershipError('Voice service returned an invalid response.', 502);
  if (!response.ok) throw new OwnershipError('The voice service could not complete this request.', response.status === 429 ? 429 : response.status >= 500 ? 502 : response.status);
  return data;
}
