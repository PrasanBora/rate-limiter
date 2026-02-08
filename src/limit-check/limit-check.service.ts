import { Injectable, Logger } from '@nestjs/common';
import { RulesCacheService } from '../rules/rules-cache.service.js';
import { TokenBucketService } from './token-bucket.service.js';
import { RuleMatcherService } from './rule-matcher.service.js';
import type { CheckResponseDto } from './dto/check-response.dto.js';
import type { RuleModel } from '../generated/prisma/models.js';

@Injectable()
export class LimitCheckService {
  private readonly logger = new Logger(LimitCheckService.name);

  constructor(
    private readonly rulesCacheService: RulesCacheService,
    private readonly tokenBucket: TokenBucketService,
    private readonly ruleMatcher: RuleMatcherService,
  ) {}

  async check(
    projectId: string,
    route: string,
    method: string,
    sourceIp?: string,
    userId?: string,
  ): Promise<CheckResponseDto> {
    try {
      // 1. Get rules from cache
      const projectRules =
        await this.rulesCacheService.getRulesForProject(projectId);

      // 2. Find matching rules
      const matchingRules = this.ruleMatcher.findMatches(
        projectRules,
        route,
        method,
        !!userId,
      );

      if (matchingRules.length === 0) {
        return this.buildAllowResponse(null, 0);
      }

      // 3. Build keys and pipeline entries
      const checks: Array<{ key: string; rule: RuleModel }> = [];

      for (const rule of matchingRules) {
        const identifier = this.tokenBucket.resolveIdentifier(
          rule.matchSource,
          sourceIp,
          userId,
        );
        if (identifier === null) continue;

        const key = this.tokenBucket.buildKey(projectId, rule.id, identifier);
        checks.push({ key, rule });
      }

      if (checks.length === 0) {
        return this.buildAllowResponse(null, 0);
      }

      // 4. Execute all checks in a single pipeline
      const results =
        await this.tokenBucket.checkBucketsPipelined(checks);

      // 5. Aggregate — ALL must pass
      let allowed = true;
      let mostRestrictiveRetryAfter = 0;
      let mostRestrictiveRemaining = Infinity;
      let denyingResult: (typeof results)[0] = null;
      let firstResult: (typeof results)[0] = null;

      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        if (result === null) continue; // fail open

        if (!firstResult) firstResult = result;

        if (!result.allowed) {
          allowed = false;
          if (result.retryAfterMs > mostRestrictiveRetryAfter) {
            mostRestrictiveRetryAfter = result.retryAfterMs;
            denyingResult = result;
          }
        }

        if (result.remaining < mostRestrictiveRemaining) {
          mostRestrictiveRemaining = result.remaining;
        }
      }

      const primaryResult = allowed ? firstResult : denyingResult;

      if (!primaryResult) {
        return this.buildAllowResponse(null, checks.length);
      }

      const resetAtSeconds = Math.ceil(
        (Date.now() + (allowed ? 0 : mostRestrictiveRetryAfter)) / 1000,
      );

      return {
        decision: allowed ? 'allow' : 'deny',
        remaining:
          mostRestrictiveRemaining === Infinity
            ? -1
            : mostRestrictiveRemaining,
        retry_after_ms: mostRestrictiveRetryAfter,
        matched_rule: {
          rule_id: primaryResult.ruleId,
          rule_name: primaryResult.ruleName,
          max_tokens: primaryResult.maxTokens,
          remaining: primaryResult.remaining,
          retry_after_ms: allowed ? null : primaryResult.retryAfterMs,
        },
        rules_evaluated: checks.length,
        rate_limit_headers: {
          'X-RateLimit-Limit': primaryResult.maxTokens,
          'X-RateLimit-Remaining': primaryResult.remaining,
          'X-RateLimit-Reset': resetAtSeconds,
          ...(allowed
            ? {}
            : {
                'Retry-After': Math.ceil(mostRestrictiveRetryAfter / 1000),
              }),
        },
      };
    } catch (err) {
      this.logger.error('Rate limit check failed, failing open', err);
      return this.buildAllowResponse(null, 0);
    }
  }

  private buildAllowResponse(
    _rule: null,
    rulesEvaluated: number,
  ): CheckResponseDto {
    return {
      decision: 'allow',
      remaining: -1,
      retry_after_ms: 0,
      matched_rule: null,
      rules_evaluated: rulesEvaluated,
      rate_limit_headers: {
        'X-RateLimit-Limit': 0,
        'X-RateLimit-Remaining': 0,
        'X-RateLimit-Reset': 0,
      },
    };
  }
}
