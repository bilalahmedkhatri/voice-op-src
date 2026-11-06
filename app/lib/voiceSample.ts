import { readFile, realpath } from 'node:fs/promises';
import { join, relative, isAbsolute } from 'node:path';
import { OwnershipError } from './auth/ownership';

export async function localVoiceSample(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new OwnershipError('Invalid voice sample ID.', 400);
  const base = await realpath(join(process.cwd(), 'app', 'voice_samples'));
  let filename: string;
  try { filename = await realpath(join(base, `${id}.wav`)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
  const rel = relative(base, filename);
  if (rel.startsWith('..') || isAbsolute(rel)) throw new OwnershipError('Invalid voice sample path.', 400);
  return readFile(filename);
}
