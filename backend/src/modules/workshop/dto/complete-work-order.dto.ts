import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CompleteWorkOrderDto {
  @ApiPropertyOptional({ example: 350000, description: 'Biaya jasa teknisi aktual' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  laborCost?: number;

  @ApiPropertyOptional({
    example: 'Filter oli diganti baru, oli mesin 4L diisi, kampas rem depan dibersihkan & disetel.',
    description: 'Hasil diagnosa dan kondisi teknis akhir',
  })
  @IsOptional()
  @IsString()
  diagnosticResult?: string;

  @ApiPropertyOptional({
    example: 'Flush oli mesin lama, pemasangan filter oli baru OEM, pengecekan tekanan ban 33 PSI.',
    description: 'Rincian tindakan mekanik di bay bengkel',
  })
  @IsOptional()
  @IsString()
  actionsTaken?: string;
}
