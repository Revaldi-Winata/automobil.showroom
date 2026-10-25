import { IsNotEmpty, IsEnum, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LeadStatus } from '@prisma/client';

/**
 * Data Transfer Object untuk memperbarui tahapan sales pipeline CRM.
 * Tahapan berjenjang: LEAD -> INQUIRY -> CONTACTED -> INTERESTED -> NEGOTIATION -> BOOKING -> SOLD / LOST.
 */
export class UpdatePipelineStatusDto {
  @ApiProperty({
    description: 'Status tahapan baru pada Sales Pipeline CRM',
    enum: LeadStatus,
    example: LeadStatus.INTERESTED,
  })
  @IsNotEmpty({ message: 'Status tahapan pipeline wajib disertakan.' })
  @IsEnum(LeadStatus, { message: 'Status tahapan pipeline tidak valid.' })
  status: LeadStatus;

  @ApiPropertyOptional({
    description: 'Catatan alasan atau kronologi perubahan status pipeline',
    example: 'Pelanggan telah mencoba unit test drive dan setuju menerima simulasi kredit',
  })
  @IsOptional()
  @IsString({ message: 'Catatan harus berupa teks.' })
  notes?: string;
}
