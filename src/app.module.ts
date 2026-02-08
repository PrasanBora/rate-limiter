import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import appConfig from './common/config/app.config.js';
import databaseConfig from './common/config/database.config.js';
import redisConfig from './common/config/redis.config.js';
import authConfig from './common/config/auth.config.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { HealthModule } from './health/health.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { ProjectsModule } from './projects/projects.module.js';
import { ApiKeysModule } from './api-keys/api-keys.module.js';
import { RulesModule } from './rules/rules.module.js';
import { LimitCheckModule } from './limit-check/limit-check.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig, redisConfig, authConfig],
    }),
    PrismaModule,
    RedisModule,
    HealthModule,
    AuthModule,
    UsersModule,
    ProjectsModule,
    ApiKeysModule,
    RulesModule,
    LimitCheckModule,
  ],
})
export class AppModule {}
