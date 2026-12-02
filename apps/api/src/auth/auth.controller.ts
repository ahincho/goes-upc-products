import { Body, Controller, Get, Header, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import type { AppRequest, AuthUser } from '../common/app-request.js';
import type { Env } from '../config/env.validation.js';
import { securityContext } from '../security/security-events.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { readCookie, SESSION_COOKIE, sessionCookieOptions } from './session-cookie.js';

export interface SessionResponse {
  user: AuthUser;
  /** Segundos hasta que expira la sesión. */
  expiresIn: number;
}

/**
 * Sesión con cookie httpOnly. El token nunca aparece en el body ni en la URL: las credenciales viajan
 * solo en el body de un POST (SEC-02) y el JWT solo en la cookie (SEC-05).
 */
@Controller('auth')
export class AuthController {
  private readonly secureCookie: boolean;

  constructor(
    private readonly auth: AuthService,
    config: ConfigService<Env, true>,
  ) {
    this.secureCookie = config.get('NODE_ENV', { infer: true }) === 'production';
  }

  /**
   * Dos límites, los dos con 429: intentos por IP (este guard) e intentos fallidos por cuenta
   * (`LoginAttemptsService`, dentro de `AuthService.login`).
   */
  @Post('login')
  @Public()
  @UseGuards(ThrottlerGuard)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async login(@Body() credentials: LoginDto, @Req() req: AppRequest, @Res({ passthrough: true }) res: Response): Promise<SessionResponse> {
    const { token, expiresIn, user } = await this.auth.login(credentials.username, credentials.password, securityContext(req));
    res.cookie(SESSION_COOKIE, token, sessionCookieOptions(this.secureCookie, expiresIn));
    return { user, expiresIn };
  }

  /**
   * El navegador no puede borrar una cookie httpOnly: la borra la API. Además revoca el token, para
   * que una copia de la cookie deje de servir antes de su expiración (OWASP A07). La cookie se borra
   * primero: si la revocación fallara, el navegador igual queda sin sesión y la API responde 500.
   */
  @Post('logout')
  @Public()
  @HttpCode(204)
  async logout(@Req() req: AppRequest, @Res({ passthrough: true }) res: Response): Promise<void> {
    res.clearCookie(SESSION_COOKIE, sessionCookieOptions(this.secureCookie));
    await this.auth.logout(readCookie(req.header('cookie'), SESSION_COOKIE), securityContext(req));
  }

  /** El usuario de la sesión, con el rol leído de la base. El front lo usa para saber quién está conectado. */
  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
