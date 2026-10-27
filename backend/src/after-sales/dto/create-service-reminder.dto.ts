import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsDateString,
  IsString,
  IsOptional,
} from 'class-validator';

/**
 * DTO untuk membuat atau menjadwalkan Service Reminder manual.
 */
export class CreateServiceReminderDto {
  @ApiProperty({
    description: 'ID Pelanggan penerima pengingat servis',
    example: 1,
  })
  @IsInt()
  @IsNotEmpty()
  customerId: number;

  @ApiProperty({
    description: 'Tanggal jatuh tempo pengingat servis (ISO 8601)',
    example: '2026-11-30T09:00:00.000Z',
  })
  @IsDateString()
  @IsNotEmpty()
  reminderDate: string;

  @ApiProperty({
    description: 'Target kilometer servis berkala (e.g. 1000, 10000, 20000 KM)',
    example: 1000,
  })
  @IsInt()
  @IsNotEmpty()
  serviceMileage: number;

  @ApiProperty({
    description: 'Pesan / catatan pengingat servis',
    example: 'Servis berkala gratis pertama 1.000 KM atau 1 bulan setelah serah terima.',
  })
  @IsString()
  @IsNotEmpty()
  reminderNotes: string;
}
