import { OwnershipError } from './auth/ownership';

export function object(value: unknown, label = 'Request'): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new OwnershipError(`${label} must be an object.`, 400);
  return value as Record<string, unknown>;
}
export function text(value: unknown, label: string, optional = false): string {
  if (optional && (value === undefined || value === null)) return '';
  if (typeof value !== 'string' || !value.trim() || value.includes('\0')) throw new OwnershipError(`${label} must be a non-empty string.`, 400);
  return value;
}
export async function jsonObject(request: Request) {
  try { return object(await request.json()); }
  catch (error) { if (error instanceof OwnershipError) throw error; throw new OwnershipError('Invalid JSON body.', 400); }
}
export function enumValue<T extends string>(value: unknown, values: readonly T[], label: string): T {
  if (!values.includes(value as T)) throw new OwnershipError(`Invalid ${label}.`, 400);
  return value as T;
}
export function parameters(value: unknown = {}) {
  const record = object(value, 'Parameters');
  for (const entry of Object.values(record)) {
    if (!['string', 'number', 'boolean'].includes(typeof entry) || (typeof entry === 'number' && !Number.isFinite(entry))) {
      throw new OwnershipError('Parameters must contain finite numbers, strings or booleans.', 400);
    }
  }
  return record;
}
export function campaign(value: unknown) {
  // Preserve every supported campaign layout, while refusing non-document JSON.
  if (Array.isArray(value)) {
    if (!value.length || value.some(item => !item || typeof item !== 'object' || Array.isArray(item))) throw new OwnershipError('Campaign entries must be objects.', 400);
    return value;
  }
  const record = object(value, 'Campaign');
  if (!Object.keys(record).length) throw new OwnershipError('Campaign must not be empty.', 400);
  return record;
}
export function schedule(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const stamp = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(stamp) || stamp < now + 600 || stamp > now + 75 * 86400) {
    throw new OwnershipError('Schedule must be between 10 minutes and 75 days from now.', 400);
  }
  return stamp;
}
