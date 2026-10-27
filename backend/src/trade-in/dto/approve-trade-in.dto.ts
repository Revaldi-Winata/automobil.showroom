import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

/**
 * DTO untuk persetujuan (approval) appraisal trade-in oleh Sales Manager / Admin.
 */
export class ApproveTradeInDto {
  @ApiProperty({
    description: 'Status keputusan persetujuan taksiran (true = disetujui & dikreditkan ke SO, false = ditolak)',
    example: true,
  })
  @IsBoolean()
  @IsNotEmpty()
  approved: boolean;

  @ApiPropertyOptional({
    description: 'Catatan tambahan alasan persetujuan atau penolakan harga taksiran',
    example: 'Disetujui dengan taksiran Rp 240.000.000 memotong outstanding balance Sales Order.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
