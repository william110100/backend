import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import type { JwtConfig } from '../config/config.types';
import type { RefreshClaims } from './interfaces/tokens.interface';

type Expiry = JwtSignOptions['expiresIn'];

@Injectable()
export class TokenService {
  private readonly cfg: JwtConfig;

  constructor(
    private readonly jwt: JwtService,
    config: ConfigService,
  ) {
    this.cfg = config.getOrThrow<JwtConfig>('jwt');
  }

  signAccessToken(sub: string, email: string): Promise<string> {
    return this.jwt.signAsync(
      { sub, email },
      {
        secret: this.cfg.accessSecret,
        expiresIn: this.cfg.accessTtl as Expiry,
      },
    );
  }

  signRefreshToken(sub: string, jti: string): Promise<string> {
    return this.jwt.signAsync(
      { sub, jti },
      {
        secret: this.cfg.refreshSecret,
        expiresIn: `${this.cfg.refreshTtlDays}d` as Expiry,
      },
    );
  }

  verifyRefreshToken(token: string): Promise<RefreshClaims> {
    return this.jwt.verifyAsync<RefreshClaims>(token, {
      secret: this.cfg.refreshSecret,
    });
  }
}
