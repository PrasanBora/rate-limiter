import { IsString, MaxLength, IsOptional } from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @MaxLength(128)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}
