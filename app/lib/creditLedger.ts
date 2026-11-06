import {getDb} from './db';
import type {UserTier} from './credits';
export async function atomicCreditChange(userId:string, amount:number, action:string, description:string, referenceId:string|null, metadata:Record<string,unknown>,tier?:UserTier) {
  const sql=getDb();
  if(!sql)throw new Error('Account storage is unavailable.');
  if(!Number.isSafeInteger(amount)||amount===0)throw new Error('Invalid credit amount.');
  const rows=await sql.query('SELECT genzee_credit_change($1,$2,$3,$4,$5,$6::jsonb,$7) AS result',
    [userId,amount,action,description,referenceId,JSON.stringify(metadata),tier??null]);
  const result=rows[0]?.result;
  if(!result||!Number.isFinite(Number(result.balance)))throw new Error('Credit update was not confirmed.');
  return result as {balance:number;tier:UserTier;replayed:boolean};
}
