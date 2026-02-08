import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, data: { name: string; description?: string }) {
    return this.prisma.project.create({
      data: { ...data, userId },
    });
  }

  async findAllByUser(userId: string) {
    return this.prisma.project.findMany({
      where: { userId, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string, userId: string) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project || !project.isActive) {
      throw new NotFoundException('Project not found');
    }
    if (project.userId !== userId) {
      throw new ForbiddenException();
    }
    return project;
  }

  async update(
    id: string,
    userId: string,
    data: { name?: string; description?: string },
  ) {
    await this.findById(id, userId);
    return this.prisma.project.update({ where: { id }, data });
  }

  async remove(id: string, userId: string) {
    await this.findById(id, userId);
    return this.prisma.project.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
