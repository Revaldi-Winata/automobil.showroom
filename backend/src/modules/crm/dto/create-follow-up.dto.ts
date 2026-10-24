import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateFollowUpDto {
  @ApiProperty({
    example: '2026-10-25T14:00:00Z',
    description: 'Scheduled date and time for the follow up',
  })
  @IsNotEmpty({ message: 'scheduledDate tidak boleh kosong' })
  @IsDateString({}, { message: 'Format scheduledDate harus ISO date string' })
  scheduledDate: string;

  @ApiPropertyOptional({
    example: '2026-10-25T14:30:00Z',
    description: 'Actual completed date and time',
  })
  @IsOptional()
  @IsDateString()
  actualDate?: string;

  @ApiProperty({
    example: 'Menghubungi customer via WhatsApp untuk simulasi kredit 5 tahun',
    description: 'Notes on follow-up activity',
  })
  @IsNotEmpty({ message: 'notes tidak boleh kosong' })
  @IsString()
  notes: string;

  @ApiPropertyOptional({
    example: 'Customer meminta simulasi leasing Mandiri Tunas Finance',
    description: 'Outcome status summary',
  })
  @IsOptional()
  @IsString()
  outcomeStatus?: string;
}
