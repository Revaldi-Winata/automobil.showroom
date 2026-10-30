import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdminCheckStage, AdminCheckResult } from '@prisma/client';

/**
 * DTO untuk pencatatan audit administrasi dokumen kendaraan (Two-Man Rule).
 */
export class CreateAdminAuditDto {
  @ApiProperty({
    enum: AdminCheckStage,
    example: AdminCheckStage.STAGE_1_PRE_ARRIVAL,
    description: 'Tahapan audit (STAGE_1_PRE_ARRIVAL sebelum tiba, STAGE_2_POST_ARRIVE setelah tiba & fisik diperiksa)',
  })
  @IsEnum(AdminCheckStage)
  @IsNotEmpty()
  checkStage: AdminCheckStage;

  @ApiProperty({
    enum: AdminCheckResult,
    example: AdminCheckResult.PASSED,
    description: 'Hasil verifikasi administrasi (PASSED, CONDITIONAL_HOLD, FAILED_REJECTED)',
  })
  @IsEnum(AdminCheckResult)
  @IsNotEmpty()
  result: AdminCheckResult;

  @ApiProperty({
    example: 'Dokumen STNK, BPKB asli, dan faktur terverifikasi cocok terhadap database Samsat & Kepolisian.',
    description: 'Rincian catatan verifikasi dokumen staf kantor',
  })
  @IsString()
  @IsNotEmpty()
  notes: string;

  @ApiPropertyOptional({
    example: '["https://storage.autodealer.com/docs/stnk-scan.pdf", "https://storage.autodealer.com/docs/bpkb-scan.pdf"]',
    description: 'Tautan file scan surat/dokumen legalitas (JSON string)',
  })
  @IsOptional()
  @IsString()
  documentUrls?: string;
}
