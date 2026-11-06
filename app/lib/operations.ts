import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from './db';
import { OwnershipError } from './auth/ownership';

export type Operation = {operation_key: string; replayed: boolean; state: string; result?: Record<string, unknown>; status_code?: number; balance?: number};
export function operationKey(request: Request) {
  const key = request.headers.get('Idempotency-Key');
  if (!key || !/^[a-zA-Z0-9_-]{16,128}$/.test(key)) throw new OwnershipError('A valid Idempotency-Key is required.', 400);
  return key;
}
export const fingerprint = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const fingerprintBytes = (value: ArrayBuffer) => createHash('sha256').update(new Uint8Array(value)).digest('hex');
export async function reserveOperation(userId: string, key: string, input: unknown, action: string, cost: number, chars = 0): Promise<Operation> {
  const sql = getDb();
  if (!sql) throw new OwnershipError('Account storage is unavailable.', 503);
  try {
    const rows = await sql`SELECT genzee_reserve_operation(${userId},${key},${fingerprint(input)},${action},${cost},${chars}) AS operation`;
    const op = rows[0]?.operation;
    if (!op) throw new Error('Invalid operation result');
    if (op.error) {
      throw new OperationResponse(NextResponse.json({error: op.error === 'DAILY_QUOTA_EXCEEDED' ? 'Daily generation or character quota exceeded. Resets at midnight UTC.' : op.error,
        code: op.error, requiredCredits: op.requiredCredits, availableCredits: op.availableCredits}, {status: op.status,
        headers: op.retry_after ? {'Retry-After': String(op.retry_after)} : {}}));
    }
    return op;
  } catch (error) {
    if (error instanceof OperationResponse) throw error;
    throw new OwnershipError('Generation accounting is unavailable. Please try again later.', 503);
  }
}
export async function finishOperation(userId: string, key: string, state: 'submitted'|'completed'|'rejected'|'uncertain', result: Record<string, unknown>, status = 200) {
  const sql = getDb();
  if (!sql) throw new OwnershipError('Account storage is unavailable.', 503);
  try { await sql`SELECT genzee_finish_operation(${userId},${key},${state},${JSON.stringify(result)}::jsonb,${status})`; }
  catch { throw new OwnershipError('Unable to confirm this operation. Check your history before trying again.', 503); }
}
export class OperationResponse extends Error { constructor(readonly response: NextResponse) { super('Operation response'); } }
export function replayOperation(op: Operation) {
  if (!op.replayed) return null;
  if (['completed','rejected','submitted'].includes(op.state) && op.result) return NextResponse.json(op.result,{status: op.status_code || 200});
  return NextResponse.json({error: 'This request was already submitted. Check history before trying again.',code:'OPERATION_PENDING',operationId:op.operation_key},
    {status:409,headers:{'Retry-After':'5'}});
}
