import { Module } from '@nestjs/common';
import { RulesController } from './rules.controller.js';
import { RulesService } from './rules.service.js';
import { RulesCacheService } from './rules-cache.service.js';
import { ProjectsModule } from '../projects/projects.module.js';

@Module({
  imports: [ProjectsModule],
  controllers: [RulesController],
  providers: [RulesService, RulesCacheService],
  exports: [RulesService, RulesCacheService],
})
export class RulesModule {}
