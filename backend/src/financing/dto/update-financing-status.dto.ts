import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { FinancingStatus } from '@prisma/client';

/**
 * DTO untuk update status evaluasi pengajuan leasing mitra.
 */
export class UpdateFinancingStatusDto {
  @ApiProperty({
    description: 'Status baru aplikasi pembiayaan leasing',
    enum: FinancingStatus,
    example: FinancingStatus.APPROVED,
  })
  @IsEnum(FinancingStatus)
  @IsNotEmpty()
  status: FinancingStatus;

  @ApiPropertyOptional({
    description: 'Catatan hasil evaluasi kredit atau alasan penolakan',
    example: 'Aplikasi disetujui dengan plafon Rp 378.880.000 tenor 36 bulan',
  })
  @IsOptional()
  @IsString()
  approvalNotes?: string;
}
