import {
  IsNotEmpty,
  IsString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { LeadSource, LeadStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk pembuatan rekaman prospek baru secara manual oleh Staf Sales / Admin.
 */
export class CreateLeadDto {
  @ApiProperty({ description: 'ID master data pelanggan', example: 1 })
  @IsNotEmpty({ message: 'Customer ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId: number;

  @ApiPropertyOptional({ description: 'ID staf sales yang ditugaskan menangani prospek', example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Assigned Sales ID harus berupa bilangan bulat.' })
  assignedSalesId?: number;

  @ApiPropertyOptional({ description: 'ID unit fisik kendaraan yang diminati', example: 2 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  interestedVehicleId?: number;

  @ApiPropertyOptional({ description: 'Kanal asal prospek', enum: LeadSource, default: LeadSource.WALK_IN })
  @IsOptional()
  @IsEnum(LeadSource, { message: 'Kanal sumber prospek tidak valid.' })
  source?: LeadSource;

  @ApiPropertyOptional({ description: 'Tahap pipeline awal', enum: LeadStatus, default: LeadStatus.LEAD })
  @IsOptional()
  @IsEnum(LeadStatus, { message: 'Status pipeline tidak valid.' })
  status?: LeadStatus;

  @ApiPropertyOptional({ description: 'Skor prioritas (1: Cold, 2: Warm, 3: Hot Deal)', default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(3)
  priorityScore?: number;

  @ApiPropertyOptional({ description: 'Estimasi anggaran belanja pelanggan dalam IDR', example: 650000000 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({}, { message: 'Budget range harus berupa angka.' })
  @Min(0, { message: 'Budget range tidak boleh bernilai negatif.' })
  budgetRange?: number;

  @ApiPropertyOptional({ description: 'Catatan preferensi unit dan preferensi pelanggan', example: 'Mencari MPV keluarga warna putih' })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
