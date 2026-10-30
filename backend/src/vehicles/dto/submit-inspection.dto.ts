import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { InspectionCategory, CheckResult } from '@prisma/client';

export class InspectionItemDto {
  @ApiProperty({
    enum: InspectionCategory,
    example: InspectionCategory.BODY_EXTERIOR,
    description: 'Sektor kategori inspeksi fisik',
  })
  @IsEnum(InspectionCategory)
  @IsNotEmpty()
  category: InspectionCategory;

  @ApiProperty({
    example: 'Kap Mesin (Hood Panel & Sealer Pabrik)',
    description: 'Judul / nama item pemeriksaan fisik',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    enum: CheckResult,
    example: CheckResult.PASS,
    description: 'Hasil uji fisik (PASS, ATTENTION_DEFECT, FAIL_CRITICAL)',
  })
  @IsEnum(CheckResult)
  @IsNotEmpty()
  result: CheckResult;

  @ApiPropertyOptional({
    example: 'Cat orisinil tebal 95 mikron, sealer pabrik utuh tanpa bekas las ulang.',
    description: 'Catatan teknis hasil observasi fisik',
  })
  @IsOptional()
  @IsString()
  defectNotes?: string;

  @ApiPropertyOptional({
    example: 'https://images.unsplash.com/photo-example-defect.jpg',
    description: 'Tautan foto bukti visual jika ditemukan cacat/baret/penyok',
  })
  @IsOptional()
  @IsString()
  defectPhotoUrl?: string;
}

/**
 * DTO penyerahan Berita Acara Uji Fisik Lapangan (Two-Man Rule: Inspektor Lapangan).
 */
export class SubmitInspectionDto {
  @ApiPropertyOptional({
    example: 'GRADE_A',
    description: 'Predikat kelayakan fisik keseluruhan (GRADE_A, GRADE_B, GRADE_C)',
  })
  @IsOptional()
  @IsString()
  overallGrade?: string;

  @ApiProperty({
    example: true,
    description: 'Pernyataan jaminan bebas tabrakan besar (sasis/bullhead utuh)',
  })
  @IsBoolean()
  isAccidentFree: boolean;

  @ApiProperty({
    example: true,
    description: 'Pernyataan jaminan bebas rendaman banjir (tidak ada lumpur/karat elektrikal)',
  })
  @IsBoolean()
  isFloodFree: boolean;

  @ApiPropertyOptional({
    example: 18450,
    description: 'Angka odometer aktual yang terbaca di panel instrumen (KM)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  actualOdometer?: number;

  @ApiPropertyOptional({
    example: 'Kondisi keseluruhan sangat istimewa, ban 85%, mesin kering halus.',
    description: 'Catatan umum inspeksi teknisi lapangan',
  })
  @IsOptional()
  @IsString()
  generalNotes?: string;

  @ApiProperty({
    type: [InspectionItemDto],
    description: 'Daftar rincian poin checklist uji fisik 150 titik',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InspectionItemDto)
  items: InspectionItemDto[];
}
