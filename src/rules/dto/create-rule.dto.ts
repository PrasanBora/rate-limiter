import {
  IsString,
  IsEnum,
  IsInt,
  IsOptional,
  IsBoolean,
  Min,
  MaxLength,
} from 'class-validator';
import { MatchSource } from '../../generated/prisma/enums.js';

export class CreateRuleDto {
  @IsString()
  @MaxLength(128)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(512)
  routePattern?: string;

  @IsOptional()
  @IsString()
  httpMethod?: string;

  @IsOptional()
  @IsEnum(MatchSource)
  matchSource?: MatchSource;

  @IsInt()
  @Min(1)
  maxTokens!: number;

  @IsInt()
  @Min(1)
  refillRate!: number;

  @IsInt()
  @Min(1)
  refillIntervalMs!: number;

  @IsOptional()
  @IsInt()
  priority?: number;

  @IsOptional()
  @IsBoolean()
  isEnabled?: boolean;
}
