import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { RuleModel } from '../generated/prisma/models.js';

const CACHE_TTL_MS = 30_000; // 30 seconds

@Injectable()
export class RulesCacheService {
  private readonly logger = new Logger(RulesCacheService.name);
  private readonly cache = new Map<
    string,
    { rules: RuleModel[]; fetchedAt: number }
  >();

  constructor(private readonly prisma: PrismaService) {}

  async getRulesForProject(projectId: string): Promise<RuleModel[]> {
    const cached = this.cache.get(projectId);
    const now = Date.now();

    if (cached && now - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.rules;
    }

    try {
      const rules = await this.prisma.rule.findMany({
        where: { projectId, isEnabled: true },
        orderBy: { priority: 'asc' },
      });
      this.cache.set(projectId, { rules, fetchedAt: now });
      return rules;
    } catch (err) {
      this.logger.error(
        `Failed to fetch rules for project ${projectId}`,
        err,
      );
      if (cached) {
        this.logger.warn('Returning stale cached rules');
        return cached.rules;
      }
      return [];
    }
  }

  invalidate(projectId: string) {
    this.cache.delete(projectId);
  }
}
