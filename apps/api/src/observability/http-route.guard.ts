import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { recordHttpRoute } from './telemetry.js';

/**
 * Registra la ruta de Nest de cada petición en su traza. Nunca rechaza.
 *
 * Es un guard porque los guards corren antes que el resto: así también quedan agrupadas por
 * endpoint las peticiones que rechaza un guard de autenticación (401 y 403), que son de las que
 * más interesa ver. Un middleware no sirve: corre antes de que Express resuelva la ruta.
 */
@Injectable()
export class HttpRouteGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (context.getType() === 'http') {
      const route: unknown = context.switchToHttp().getRequest<{ route?: { path?: unknown } }>().route?.path;
      if (typeof route === 'string') recordHttpRoute(route);
    }
    return true;
  }
}
