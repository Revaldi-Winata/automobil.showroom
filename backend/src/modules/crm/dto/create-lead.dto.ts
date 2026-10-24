import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { LeadSource } from '@prisma/client';

export class CreateLeadDto {
  @ApiPropertyOptional({ example: 1, description: 'Existing customer ID (if known)' })
  @IsOptional()
  @IsNumber()
  customerId?: number;

  @ApiProperty({ example: 'Bambang Sutrisno', description: 'Customer full name' })
  @IsNotEmpty({ message: 'Nama konsumen tidak boleh kosong' })
  @IsString()
  customerName: string;

  @ApiProperty({ example: '0811987654', description: 'Customer phone / WhatsApp' })
  @IsNotEmpty({ message: 'Nomor telepon tidak boleh kosong' })
  @IsString()
  phone: string;

  @ApiPropertyOptional({ example: 'bambang@corp.co.id', description: 'Customer email' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({
    enum: LeadSource,
    default: LeadSource.WEBSITE_CATALOG,
    description: 'Source where the lead originated',
  })
  @IsOptional()
  @IsEnum(LeadSource)
  source?: LeadSource;

  @ApiPropertyOptional({ example: 850000000, description: 'Budget estimation in IDR' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  budgetRange?: number;

  @ApiPropertyOptional({ example: 'Tertarik Apex GT Sedan warna hitam', description: 'Interaction notes' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 3, description: 'Assigned Sales User ID' })
  @IsOptional()
  @IsNumber()
  assignedSalesId?: number;
}
