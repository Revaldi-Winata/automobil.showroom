import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEmail,
  IsEnum,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CustomerClassification } from '@prisma/client';

export class CreateCustomerDto {
  @ApiProperty({ description: 'Nama lengkap pelanggan', example: 'Agus Setiawan' })
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi.' })
  @IsString({ message: 'Nama harus berupa teks.' })
  fullName: string;

  @ApiProperty({ description: 'Nomor WhatsApp / telepon utama', example: '081234567890' })
  @IsNotEmpty({ message: 'Nomor telepon wajib diisi.' })
  @IsString({ message: 'Nomor telepon harus berupa teks.' })
  phone: string;

  @ApiPropertyOptional({ description: 'Alamat email', example: 'agus@gmail.com' })
  @IsOptional()
  @IsEmail({}, { message: 'Format email tidak valid.' })
  email?: string;

  @ApiPropertyOptional({ description: 'Nomor identitas NIK KTP / NPWP', example: '3171012345678901' })
  @IsOptional()
  @IsString()
  identityNumber?: string;

  @ApiPropertyOptional({ description: 'Alamat domisili lengkap', example: 'Jl. Sudirman No. 45, Kebayoran Baru' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Kota domisili', example: 'Jakarta Selatan' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Profesi / pekerjaan (krusial untuk asesmen leasing)', example: 'Direktur Keuangan PT Maju Jaya' })
  @IsOptional()
  @IsString()
  occupation?: string;

  @ApiPropertyOptional({ description: 'Klasifikasi pelanggan', enum: CustomerClassification, default: CustomerClassification.INDIVIDUAL_REGULAR })
  @IsOptional()
  @IsEnum(CustomerClassification)
  classification?: CustomerClassification;
}

export class UpdateCustomerDto {
  @ApiPropertyOptional({ description: 'Nama lengkap pelanggan' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({ description: 'Nomor telepon WhatsApp' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: 'Alamat email' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ description: 'Nomor identitas NIK KTP / NPWP' })
  @IsOptional()
  @IsString()
  identityNumber?: string;

  @ApiPropertyOptional({ description: 'Alamat domisili lengkap' })
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional({ description: 'Kota domisili' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ description: 'Profesi / pekerjaan' })
  @IsOptional()
  @IsString()
  occupation?: string;

  @ApiPropertyOptional({ description: 'Klasifikasi pelanggan', enum: CustomerClassification })
  @IsOptional()
  @IsEnum(CustomerClassification)
  classification?: CustomerClassification;
}
