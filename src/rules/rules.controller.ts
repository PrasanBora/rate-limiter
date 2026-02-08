import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { RulesService } from './rules.service.js';
import { CreateRuleDto } from './dto/create-rule.dto.js';
import { UpdateRuleDto } from './dto/update-rule.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { ProjectsService } from '../projects/projects.service.js';

@Controller('v1/projects/:projectId/rules')
export class RulesController {
  constructor(
    private readonly rulesService: RulesService,
    private readonly projectsService: ProjectsService,
  ) {}

  @Post()
  async create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateRuleDto,
  ) {
    await this.projectsService.findById(projectId, userId);
    return this.rulesService.create(projectId, dto);
  }

  @Get()
  async findAll(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.projectsService.findById(projectId, userId);
    return this.rulesService.findAllByProject(projectId);
  }

  @Get(':ruleId')
  async findOne(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('ruleId', ParseUUIDPipe) ruleId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.projectsService.findById(projectId, userId);
    return this.rulesService.findById(ruleId, projectId);
  }

  @Patch(':ruleId')
  async update(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('ruleId', ParseUUIDPipe) ruleId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateRuleDto,
  ) {
    await this.projectsService.findById(projectId, userId);
    return this.rulesService.update(ruleId, projectId, dto);
  }

  @Delete(':ruleId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('ruleId', ParseUUIDPipe) ruleId: string,
    @CurrentUser('id') userId: string,
  ) {
    await this.projectsService.findById(projectId, userId);
    await this.rulesService.remove(ruleId, projectId);
  }
}
