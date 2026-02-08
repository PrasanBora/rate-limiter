import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { generateApiKey } from './api-keys.util.js';

@Injectable()
export class ApiKeysService {
  constructor(private readonly prisma: PrismaService) {}

  async create(projectId: string, label?: string) {
    const { fullKey, keyHash, keyPrefix } = generateApiKey();

    const apiKey = await this.prisma.apiKey.create({
      data: { projectId, keyHash, keyPrefix, label },
    });

    // Return the full key ONCE
    return {
      id: apiKey.id,
      key: fullKey,
      keyPrefix: apiKey.keyPrefix,
      label: apiKey.label,
      createdAt: apiKey.createdAt,
    };
  }

  async findAllByProject(projectId: string) {
    return this.prisma.apiKey.findMany({
      where: { projectId, revokedAt: null },
      select: {
        id: true,
        keyPrefix: true,
        label: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revoke(id: string, projectId: string) {
    const key = await this.prisma.apiKey.findUnique({ where: { id } });
    if (!key || key.projectId !== projectId) {
      throw new NotFoundException('API key not found');
    }
    return this.prisma.apiKey.update({
      where: { id },
      data: { revokedAt: new Date() },
    });
  }

  async rotate(id: string, projectId: string) {
    const oldKey = await this.prisma.apiKey.findUnique({ where: { id } });
    if (!oldKey || oldKey.projectId !== projectId) {
      throw new NotFoundException('API key not found');
    }

    const { fullKey, keyHash, keyPrefix } = generateApiKey();

    // Atomically revoke old and create new
    const [, newKey] = await this.prisma.$transaction([
      this.prisma.apiKey.update({
        where: { id },
        data: { revokedAt: new Date() },
      }),
      this.prisma.apiKey.create({
        data: {
          projectId,
          keyHash,
          keyPrefix,
          label: oldKey.label,
        },
      }),
    ]);

    return {
      id: newKey.id,
      key: fullKey,
      keyPrefix: newKey.keyPrefix,
      label: newKey.label,
      createdAt: newKey.createdAt,
    };
  }
}
