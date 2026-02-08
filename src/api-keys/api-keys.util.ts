import { randomBytes, createHash } from 'crypto';

export interface GeneratedApiKey {
  fullKey: string;
  keyHash: string;
  keyPrefix: string;
}

export function generateApiKey(): GeneratedApiKey {
  const randomPart = randomBytes(20).toString('hex');
  const fullKey = `rl_live_${randomPart}`;
  const keyHash = createHash('sha256').update(fullKey).digest('hex');
  const keyPrefix = fullKey.substring(0, 16);
  return { fullKey, keyHash, keyPrefix };
}

export function hashApiKey(fullKey: string): string {
  return createHash('sha256').update(fullKey).digest('hex');
}
