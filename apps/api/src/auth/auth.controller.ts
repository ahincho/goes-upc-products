import { Body, Controller, Get, Header, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { AuthUser } from '../common/app-request.js';
import { AuthService, type LoginResponse } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';

/**
 * Login y sesión. Todas las rutas exigen `X-Jwt-Secret` (JwtSecretGuard). El login es `@Public()`
 * (sin token) y tiene límite de intentos por IP: superado, responde 429.
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** El que usa el front: las credenciales viajan en el body (SEC-02). */
  @Post('login')
  @Public()
  @UseGuards(ThrottlerGuard)
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  loginWithBody(@Body() credentials: LoginDto): Promise<LoginResponse> {
    return this.auth.login(credentials.username, credentials.password);
  }

  /**
   * Contrato del PDF: credenciales en la query. Se mantiene para quien lo pruebe tal cual; la respuesta
   * no se guarda en caché y la query no aparece en los logs ni en los errores.
   */
  @Get('login')
  @Public()
  @UseGuards(ThrottlerGuard)
  @Header('Cache-Control', 'no-store')
  loginWithQuery(@Query() credentials: LoginDto): Promise<LoginResponse> {
    return this.auth.login(credentials.username, credentials.password);
  }

  /** El usuario del token, con el rol leído de la base. El front lo usa para validar la sesión guardada. */
  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: AuthUser): AuthUser {
    return user;
  }
}
