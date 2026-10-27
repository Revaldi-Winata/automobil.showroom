import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsPositive, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO untuk request kalkulasi simulasi kredit pembiayaan mobil.
 */
export class CalculateSimulationDto {
  @ApiProperty({
    description: 'Harga On The Road (OTR) kendaraan dalam Rupiah',
    example: 473600000,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  vehiclePrice: number;

  @ApiProperty({
    description: 'Persentase Down Payment (DP) minimal 20% maksimal 80%',
    example: 20,
    minimum: 10,
    maximum: 90,
  })
  @IsNumber()
  @Min(10)
  @Max(90)
  @Type(() => Number)
  downPaymentPercentage: number;

  @ApiProperty({
    description: 'Jangka waktu tenor pembiayaan dalam satuan bulan (12, 24, 36, 48, 60)',
    example: 36,
    enum: [12, 24, 36, 48, 60],
  })
  @IsNumber()
  @Min(12)
  @Max(84)
  @Type(() => Number)
  tenorMonths: number;

  @ApiProperty({
    description: 'Estimasi suku bunga flat per tahun dalam persen (misal: 4.5% = 4.5)',
    example: 4.5,
    default: 4.5,
  })
  @IsNumber()
  @IsPositive()
  @Type(() => Number)
  annualInterestRate: number;
}
