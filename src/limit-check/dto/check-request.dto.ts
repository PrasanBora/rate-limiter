import { IsString, IsOptional, IsEnum, MaxLength } from 'class-validator';

export enum HttpMethodEnum {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
  HEAD = 'HEAD',
  OPTIONS = 'OPTIONS',
}

export class CheckRequestDto {
  @IsString()
  @MaxLength(2048)
  route!: string;

  @IsEnum(HttpMethodEnum)
  method!: HttpMethodEnum;

  @IsOptional()
  @IsString()
  source_ip?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  user_id?: string;
}
