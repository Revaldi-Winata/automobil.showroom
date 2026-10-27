import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO untuk pencatatan inspeksi dan penilaian awal kendaraan tukar tambah (Trade-In).
 */
export class CreateTradeInAppraisalDto {
  @ApiProperty({
    description: 'ID Sales Order yang dikaitkan dengan unit tukar tambah',
    example: 1,
  })
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  salesOrderId: number;

  @ApiProperty({
    description: 'Merek kendaraan lama pelanggan (e.g. Honda, Toyota, Mitsubishi)',
    example: 'Honda',
  })
  @IsString()
  @IsNotEmpty()
  vehicleBrand: string;

  @ApiProperty({
    description: 'Model kendaraan lama pelanggan (e.g. HR-V 1.5 E CVT, Avanza 1.5 Veloz)',
    example: 'HR-V 1.5 E CVT',
  })
  @IsString()
  @IsNotEmpty()
  vehicleModel: string;

  @ApiProperty({
    description: 'Tahun pembuatan kendaraan',
    example: 2021,
  })
  @IsInt()
  @Min(1990)
  @Max(2030)
  @Type(() => Number)
  manufactureYear: number;

  @ApiProperty({
    description: 'Jarak tempuh kendaraan pada odometer dalam kilometer (KM)',
    example: 45000,
  })
  @IsInt()
  @Min(0)
  @Type(() => Number)
  odometerReading: number;

  @ApiProperty({
    description: 'Nomor plat registrasi kendaraan (e.g. B 1234 XYZ)',
    example: 'B 1234 XYZ',
  })
  @IsString()
  @IsNotEmpty()
  licensePlate: string;

  @ApiProperty({
    description: 'Penilaian kondisi umum fisik dan mekanikal (e.g. Excellent, Good, Fair, Poor)',
    example: 'Good',
  })
  @IsString()
  @IsNotEmpty()
  overallCondition: string;

  @ApiPropertyOptional({
    description: 'Laporan rinci hasil inspeksi teknis appraisal (bodi, mesin, interior, kelistrikan)',
    example: 'Kondisi mesin prima bebas rembes, baret halus bemper belakang, interior orisinil terawat.',
  })
  @IsOptional()
  @IsString()
  inspectionReport?: string;

  @ApiProperty({
    description: 'Nilai taksiran harga pasar mobil bekas yang diajukan (dalam Rupiah)',
    example: 240000000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  appraisedValue: number;
}
