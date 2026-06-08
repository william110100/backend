import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { Public } from '../common/decorators/public.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Cookies } from '../common/decorators/cookies.decorator';
import type { CookieConfig } from '../config/config.types';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const REFRESH_COOKIE = 'refresh_token';
const REFRESH_COOKIE_PATH = '/api/auth';

@Controller('auth')
export class AuthController {
  private readonly cookie: CookieConfig;
  private readonly refreshMaxAgeMs: number;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService,
  ) {
    this.cookie = config.getOrThrow<CookieConfig>('cookie');
    this.refreshMaxAgeMs = this.cookie.refreshTtlDays * 86_400 * 1000;
  }

  @Public()
  @Throttle({ default: { limit: 3, ttl: 3_600_000 } })
  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } = await this.auth.register(dto);
    this.setRefreshCookie(res, refreshToken);
    return { user, accessToken };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { user, accessToken, refreshToken } = await this.auth.login(dto);
    this.setRefreshCookie(res, refreshToken);
    return { user, accessToken };
  }

  @Public()
  @HttpCode(HttpStatus.OK)
  @Post('refresh')
  async refresh(
    @Cookies(REFRESH_COOKIE) token: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ) {
    if (!token) throw new UnauthorizedException('Missing refresh token');
    const { user, accessToken, refreshToken } = await this.auth.refresh(token);
    this.setRefreshCookie(res, refreshToken);
    return { user, accessToken };
  }

  @Public()
  @HttpCode(HttpStatus.NO_CONTENT)
  @Post('logout')
  async logout(
    @Cookies(REFRESH_COOKIE) token: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    await this.auth.logout(token);
    this.clearRefreshCookie(res);
  }

  @Get('me')
  async me(@CurrentUser('userId') userId: string) {
    return { user: await this.auth.getProfile(userId) };
  }

  private setRefreshCookie(res: Response, token: string): void {
    res.cookie(REFRESH_COOKIE, token, {
      httpOnly: true,
      secure: this.cookie.secure,
      sameSite: 'lax',
      path: REFRESH_COOKIE_PATH,
      domain: this.cookie.domain,
      maxAge: this.refreshMaxAgeMs,
    });
  }

  private clearRefreshCookie(res: Response): void {
    res.clearCookie(REFRESH_COOKIE, {
      httpOnly: true,
      secure: this.cookie.secure,
      sameSite: 'lax',
      path: REFRESH_COOKIE_PATH,
      domain: this.cookie.domain,
    });
  }
}
