import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNumber,
  Min,
  IsNotEmpty,
  IsString,
  IsOptional,
  IsInt,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO untuk penyelesaian pengerjaan Work Order bengkel.
 */
export class CompleteWorkOrderDto {
  @ApiPropertyOptional({
    description: 'Biaya jasa teknisi / ongkos kerja mekanik (IDR)',
    example: 250000,
    default: 0,
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  laborCost?: number;

  @ApiProperty({
    description: 'Catatan hasil diagnosa teknis mekanik',
    example: 'Bantalan rem depan kiri aus hingga 1.5mm. Cakram rem mengalami goresan minor.',
  })
  @IsString()
  @IsNotEmpty()
  diagnosticResult: string;

  @ApiProperty({
    description: 'Tindakan teknis dan perbaikan yang telah dilakukan',
    example: 'Penggantian satu set kampas rem depan genuine dan pembubutan ringan permukaan cakram.',
  })
  @IsString()
  @IsNotEmpty()
  actionsTaken: string;

  @ApiPropertyOptional({
    description: 'Kilometer aktual akhir kendaraan setelah uji jalan purna-servis',
    example: 15425,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  finalMileage?: number;
}
