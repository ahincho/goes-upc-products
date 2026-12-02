import { Global, Module } from '@nestjs/common';
import { SecurityEvents } from './security-events.js';

/** Eventos de seguridad (SEG-11). Global: los emiten la autenticación, el catálogo, la carga y el filtro de errores. */
@Global()
@Module({
  providers: [SecurityEvents],
  exports: [SecurityEvents],
})
export class SecurityModule {}
