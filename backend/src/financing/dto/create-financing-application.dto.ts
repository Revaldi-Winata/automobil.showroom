import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO untuk pengajuan aplikasi pembiayaan leasing mitra dealer.
 */
export class CreateFinancingApplicationDto {
  @ApiProperty({
    description: 'ID Sales Order yang diajukan pembiayaan kreditnya',
    example: 1,
  })
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  salesOrderId: number;

  @ApiProperty({
    description: 'Nama institusi/perusahaan leasing (e.g. BCA Finance, Mandiri Tunas Finance, Maybank Finance)',
    example: 'BCA Finance',
  })
  @IsString()
  @IsNotEmpty()
  leasingProviderName: string;

  @ApiProperty({
    description: 'Nominal Down Payment (DP) yang disetor pelanggan',
    example: 94720000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  downPayment: number;

  @ApiProperty({
    description: 'Pokok pinjaman yang dibiayai oleh leasing',
    example: 378880000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  financedAmount: number;

  @ApiProperty({
    description: 'Tenor pembiayaan dalam bulan (12, 24, 36, 48, 60)',
    example: 36,
  })
  @IsInt()
  @Min(12)
  @Max(84)
  @Type(() => Number)
  tenorMonths: number;

  @ApiProperty({
    description: 'Suku bunga tahunan (persen)',
    example: 4.5,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  annualInterestRate: number;

  @ApiProperty({
    description: 'Estimasi cicilan per bulan',
    example: 11945244,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  estimatedMonthlyCost: number;

  @ApiPropertyOptional({
    description: 'Catatan tambahan atau referensi dokumen pengajuan kredit',
    example: 'Aplikasi diproses via BCA Finance Cabang Thamrin',
  })
  @IsOptional()
  @IsString()
  approvalNotes?: string;
}
