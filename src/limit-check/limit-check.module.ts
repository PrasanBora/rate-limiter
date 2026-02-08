import { Module } from '@nestjs/common';
import { LimitCheckController } from './limit-check.controller.js';
import { LimitCheckService } from './limit-check.service.js';
import { TokenBucketService } from './token-bucket.service.js';
import { RuleMatcherService } from './rule-matcher.service.js';
import { RulesModule } from '../rules/rules.module.js';
import { ApiKeysModule } from '../api-keys/api-keys.module.js';

@Module({
  imports: [RulesModule, ApiKeysModule],
  controllers: [LimitCheckController],
  providers: [LimitCheckService, TokenBucketService, RuleMatcherService],
})
export class LimitCheckModule {}
