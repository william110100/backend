import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import { UsersService } from '../users/users.service';
import { RedisService } from '../redis/redis.service';
import { refreshKey, refreshKeyPattern } from '../redis/redis.constants';
import { sha256 } from '../common/utils/hash';
import type { UserDocument } from '../users/schemas/user.schema';
import type { JwtConfig } from '../config/config.types';
import { TokenService } from './token.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { AuthResult } from './interfaces/tokens.interface';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly refreshTtlSeconds: number;

  constructor(
    private readonly users: UsersService,
    private readonly tokens: TokenService,
    private readonly redis: RedisService,
    config: ConfigService,
  ) {
    this.refreshTtlSeconds =
      config.getOrThrow<JwtConfig>('jwt').refreshTtlDays * 86_400;
  }

  async register(dto: RegisterDto): Promise<AuthResult> {
    const user = await this.users.create(dto.name, dto.email, dto.password);
    return this.issueSession(user);
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.users.verifyCredentials(dto.email, dto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return this.issueSession(user);
  }

  async getProfile(userId: string): Promise<UserDocument> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedException();
    return user;
  }

  async refresh(presentedToken: string): Promise<AuthResult> {
    let sub: string;
    let jti: string;
    try {
      ({ sub, jti } = await this.tokens.verifyRefreshToken(presentedToken));
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const stored = await this.redis.getDel(refreshKey(sub, jti));
    if (!stored || stored !== sha256(presentedToken)) {
      this.logger.warn(
        `Refresh token reuse/mismatch for user ${sub} — revoking all sessions`,
      );
      await this.redis.deleteByPattern(refreshKeyPattern(sub));
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.users.findById(sub);
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    return this.issueSession(user);
  }

  async logout(presentedToken: string | undefined): Promise<void> {
    if (!presentedToken) return;
    try {
      const { sub, jti } = await this.tokens.verifyRefreshToken(presentedToken);
      await this.redis.del(refreshKey(sub, jti));
    } catch {}
  }

  private async issueSession(user: UserDocument): Promise<AuthResult> {
    const userId = String(user._id);
    const jti = randomUUID();
    const accessToken = await this.tokens.signAccessToken(userId, user.email);
    const refreshToken = await this.tokens.signRefreshToken(userId, jti);

    await this.redis.setEx(
      refreshKey(userId, jti),
      sha256(refreshToken),
      this.refreshTtlSeconds,
    );

    return { user, accessToken, refreshToken };
  }
}
