import { Controller, Post, Body, UseGuards, Req } from '@nestjs/common';
import { LimitCheckService } from './limit-check.service.js';
import { CheckRequestDto } from './dto/check-request.dto.js';
import { ApiKeyGuard } from '../api-keys/guards/api-key.guard.js';
import { Public } from '../common/decorators/public.decorator.js';
import type { Request } from 'express';

@Controller('v1/limit')
export class LimitCheckController {
  constructor(private readonly limitCheckService: LimitCheckService) {}

  @Post('check')
  @Public()
  @UseGuards(ApiKeyGuard)
  async check(@Body() dto: CheckRequestDto, @Req() req: Request) {
    const project = (req as any).project as { id: string };
    return this.limitCheckService.check(
      project.id,
      dto.route,
      dto.method,
      dto.source_ip,
      dto.user_id,
    );
  }
}
