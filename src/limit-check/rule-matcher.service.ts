import { Injectable } from '@nestjs/common';
import { minimatch } from 'minimatch';
import type { RuleModel } from '../generated/prisma/models.js';

@Injectable()
export class RuleMatcherService {
  private readonly matcherCache = new Map<string, ReturnType<typeof minimatch.filter>>();

  findMatches(
    rules: RuleModel[],
    route: string,
    method: string,
    hasUserId: boolean,
  ): RuleModel[] {
    return rules.filter((rule) => {
      if (!rule.isEnabled) return false;

      // Match HTTP method
      if (
        rule.httpMethod !== 'ANY' &&
        rule.httpMethod.toUpperCase() !== method.toUpperCase()
      ) {
        return false;
      }

      // Match route pattern
      if (rule.routePattern !== '*') {
        if (!this.matchRoute(rule.routePattern, route)) {
          return false;
        }
      }

      // Check if matchSource scope is satisfiable
      if (
        (rule.matchSource === 'user_id' || rule.matchSource === 'ip_user') &&
        !hasUserId
      ) {
        return false;
      }

      return true;
    });
  }

  private matchRoute(pattern: string, route: string): boolean {
    return minimatch(route, pattern, { nocase: true, dot: true });
  }
}
