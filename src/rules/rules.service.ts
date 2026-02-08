import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RulesCacheService } from './rules-cache.service.js';
import type { MatchSource } from '../generated/prisma/enums.js';

@Injectable()
export class RulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rulesCacheService: RulesCacheService,
  ) {}

  async create(
    projectId: string,
    data: {
      name: string;
      routePattern?: string;
      httpMethod?: string;
      matchSource?: MatchSource;
      maxTokens: number;
      refillRate: number;
      refillIntervalMs: number;
      priority?: number;
      isEnabled?: boolean;
    },
  ) {
    const rule = await this.prisma.rule.create({
      data: { projectId, ...data },
    });
    this.rulesCacheService.invalidate(projectId);
    return rule;
  }

  async findAllByProject(projectId: string) {
    return this.prisma.rule.findMany({
      where: { projectId },
      orderBy: { priority: 'asc' },
    });
  }

  async findById(id: string, projectId: string) {
    const rule = await this.prisma.rule.findUnique({ where: { id } });
    if (!rule || rule.projectId !== projectId) {
      throw new NotFoundException('Rule not found');
    }
    return rule;
  }

  async update(
    id: string,
    projectId: string,
    data: {
      name?: string;
      routePattern?: string;
      httpMethod?: string;
      matchSource?: MatchSource;
      maxTokens?: number;
      refillRate?: number;
      refillIntervalMs?: number;
      priority?: number;
      isEnabled?: boolean;
    },
  ) {
    await this.findById(id, projectId);
    const rule = await this.prisma.rule.update({ where: { id }, data });
    this.rulesCacheService.invalidate(projectId);
    return rule;
  }

  async remove(id: string, projectId: string) {
    await this.findById(id, projectId);
    await this.prisma.rule.delete({ where: { id } });
    this.rulesCacheService.invalidate(projectId);
  }
}
