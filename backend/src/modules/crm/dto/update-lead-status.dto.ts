import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { LeadStatus } from '@prisma/client';

export class UpdateLeadStatusDto {
  @ApiProperty({
    enum: LeadStatus,
    example: LeadStatus.INTERESTED,
    description: 'Updated pipeline status stage',
  })
  @IsNotEmpty({ message: 'Status tidak boleh kosong' })
  @IsEnum(LeadStatus)
  status: LeadStatus;

  @ApiPropertyOptional({
    example: 'Customer setuju untuk menjadwalkan test drive akhir pekan ini',
    description: 'Optional interaction progress notes',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
