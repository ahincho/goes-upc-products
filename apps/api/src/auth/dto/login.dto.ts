import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/**
 * Credenciales: en el body de `POST /auth/login` o en la query de `GET /auth/login`.
 * Con `stopAtFirstError`, class-validator evalúa los decoradores de abajo hacia arriba:
 * el de obligatorio va último para que sea el primero en reportarse.
 */
export class LoginDto {
  @MaxLength(255, { message: 'username admite hasta 255 caracteres' })
  @IsString({ message: 'username debe ser texto' })
  @IsNotEmpty({ message: 'username es obligatorio' })
  username: string;

  @MaxLength(255, { message: 'password admite hasta 255 caracteres' })
  @IsString({ message: 'password debe ser texto' })
  @IsNotEmpty({ message: 'password es obligatorio' })
  password: string;
}
