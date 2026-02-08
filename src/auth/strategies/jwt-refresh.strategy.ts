import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(Strategy, 'jwt-refresh') {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromBodyField('refreshToken'),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('auth.jwtRefreshSecret')!,
      passReqToCallback: true as const,
    });
  }

  validate(req: Request, payload: { sub: string; email: string; familyId: string }) {
    const refreshToken = (req.body as Record<string, string>).refreshToken;
    return {
      id: payload.sub,
      email: payload.email,
      familyId: payload.familyId,
      refreshToken,
    };
  }
}
