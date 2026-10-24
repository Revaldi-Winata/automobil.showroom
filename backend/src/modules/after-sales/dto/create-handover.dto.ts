import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateHandoverDto {
  @ApiProperty({ example: 4, description: 'ID Sales Order yang akan diserahterimakan' })
  @IsInt({ message: 'salesOrderId harus berupa bilangan bulat' })
  @IsNotEmpty({ message: 'salesOrderId tidak boleh kosong' })
  salesOrderId: number;

  @ApiProperty({ example: '2026-10-25T10:00:00Z', description: 'Jadwal tanggal serah terima kendaraan' })
  @IsDateString({}, { message: 'Format scheduledDate harus ISO-8601 string' })
  @IsNotEmpty({ message: 'scheduledDate tidak boleh kosong' })
  scheduledDate: string;

  @ApiPropertyOptional({ example: 'Serah terima di showroom SCBD Jakarta', description: 'Catatan serah terima' })
  @IsOptional()
  @IsString()
  notes?: string;
}
