import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

/**
 * Data Transfer Object untuk autentikasi kredensial pengguna (Login).
 */
export class LoginDto {
  @ApiProperty({ example: 'admin@automobil.com', description: 'Alamat email akun terdaftar' })
  @IsEmail({}, { message: 'Format alamat email tidak valid' })
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'Password123!', description: 'Kata sandi pengguna' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
