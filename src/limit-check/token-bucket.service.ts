import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { createHash } from 'crypto';
import { RedisService } from '../redis/redis.service.js';
import type { RuleModel } from '../generated/prisma/models.js';
import type { MatchSource } from '../generated/prisma/enums.js';

const LUA_SCRIPT = `
local key              = KEYS[1]
local max_tokens       = tonumber(ARGV[1])
local refill_rate      = tonumber(ARGV[2])
local refill_interval  = tonumber(ARGV[3])
local now              = tonumber(ARGV[4])
local ttl_ms           = tonumber(ARGV[5])

local bucket = redis.call('HMGET', key, 't', 'ts')
local tokens = tonumber(bucket[1])
local last_refill = tonumber(bucket[2])

if tokens == nil or last_refill == nil then
    tokens = max_tokens
    last_refill = now
end

local elapsed = now - last_refill
if elapsed > 0 and refill_interval > 0 then
    local intervals_passed = math.floor(elapsed / refill_interval)
    if intervals_passed > 0 then
        tokens = math.min(max_tokens, tokens + (intervals_passed * refill_rate))
        last_refill = last_refill + (intervals_passed * refill_interval)
    end
end

if tokens >= 1 then
    tokens = tokens - 1
    redis.call('HMSET', key, 't', tostring(tokens), 'ts', tostring(last_refill))
    redis.call('PEXPIRE', key, ttl_ms)
    return {1, math.floor(tokens), 0}
else
    redis.call('HMSET', key, 't', tostring(tokens), 'ts', tostring(last_refill))
    redis.call('PEXPIRE', key, ttl_ms)
    local elapsed_in_current = now - last_refill
    local retry_after = refill_interval - elapsed_in_current
    if retry_after < 0 then retry_after = 0 end
    return {0, 0, math.ceil(retry_after)}
end
`;

export interface BucketCheckResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
  ruleId: string;
  ruleName: string;
  maxTokens: number;
}

const REDIS_TIMEOUT_MS = 50;

@Injectable()
export class TokenBucketService implements OnModuleInit {
  private readonly logger = new Logger(TokenBucketService.name);
  private scriptSha: string = '';

  constructor(private readonly redis: RedisService) {}

  async onModuleInit() {
    try {
      this.scriptSha = (await this.redis.script(
        'LOAD',
        LUA_SCRIPT,
      )) as string;
      this.logger.log(`Lua script loaded, SHA: ${this.scriptSha}`);
    } catch (err) {
      this.logger.error('Failed to load Lua script', err);
    }
  }

  buildKey(projectId: string, ruleId: string, identifier: string): string {
    const id =
      identifier.length > 64
        ? createHash('sha256')
            .update(identifier)
            .digest('hex')
            .substring(0, 16)
        : identifier;
    return `rl:${projectId}:${ruleId}:${id}`;
  }

  resolveIdentifier(
    matchSource: MatchSource,
    ip: string | undefined,
    userId: string | undefined,
  ): string | null {
    switch (matchSource) {
      case 'ip':
        return ip ?? null;
      case 'user_id':
        return userId ?? null;
      case 'ip_user':
        return ip && userId ? `${ip}:${userId}` : null;
      case 'global':
        return 'global';
      default:
        return null;
    }
  }

  calculateTtlMs(rule: RuleModel): number {
    const fullReplenishMs =
      (rule.maxTokens / rule.refillRate) * rule.refillIntervalMs;
    return Math.ceil(fullReplenishMs * 2);
  }

  async checkBucketsPipelined(
    checks: Array<{ key: string; rule: RuleModel }>,
  ): Promise<Array<BucketCheckResult | null>> {
    if (!this.scriptSha) {
      return checks.map(() => null);
    }

    const nowMs = Date.now();
    const pipeline = this.redis.pipeline();

    for (const { key, rule } of checks) {
      const ttlMs = this.calculateTtlMs(rule);
      pipeline.evalsha(
        this.scriptSha,
        1,
        key,
        rule.maxTokens.toString(),
        rule.refillRate.toString(),
        rule.refillIntervalMs.toString(),
        nowMs.toString(),
        ttlMs.toString(),
      );
    }

    try {
      const rawResults = await Promise.race([
        pipeline.exec(),
        this.timeout(REDIS_TIMEOUT_MS),
      ]);

      if (rawResults === null) {
        this.logger.warn('Redis pipeline timed out, failing open');
        return checks.map(() => null);
      }

      return rawResults.map(
        (entry: [Error | null, unknown] | null, idx: number) => {
          if (!entry) return null;
          const [err, result] = entry;
          if (err) {
            this.logger.error(`Pipeline entry ${idx} error`, err);
            if (
              err instanceof Error &&
              err.message.includes('NOSCRIPT')
            ) {
              this.reloadScript().catch(() => {});
            }
            return null;
          }
          const [allowed, remaining, retryAfter] = result as [
            number,
            number,
            number,
          ];
          return {
            allowed: allowed === 1,
            remaining,
            retryAfterMs: retryAfter,
            ruleId: checks[idx].rule.id,
            ruleName: checks[idx].rule.name,
            maxTokens: checks[idx].rule.maxTokens,
          };
        },
      );
    } catch (err) {
      this.logger.error('Pipeline execution error, failing open', err);
      return checks.map(() => null);
    }
  }

  private timeout(ms: number): Promise<null> {
    return new Promise((resolve) => setTimeout(() => resolve(null), ms));
  }

  private async reloadScript(): Promise<void> {
    try {
      this.scriptSha = (await this.redis.script(
        'LOAD',
        LUA_SCRIPT,
      )) as string;
      this.logger.log('Lua script reloaded');
    } catch (err) {
      this.logger.error('Failed to reload Lua script', err);
    }
  }
}
