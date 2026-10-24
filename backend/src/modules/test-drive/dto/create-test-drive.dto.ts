import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTestDriveDto {
  @ApiProperty({ example: 1, description: 'ID Unit Kendaraan yang diajukan test drive' })
  @IsNotEmpty({ message: 'vehicleId tidak boleh kosong' })
  @Type(() => Number)
  @IsNumber()
  vehicleId: number;

  @ApiProperty({
    example: '2026-10-25T14:00:00Z',
    description: 'Jadwal waktu pelaksanaan uji berkendara',
  })
  @IsNotEmpty({ message: 'scheduledDate tidak boleh kosong' })
  @IsDateString({}, { message: 'Format scheduledDate harus ISO string yang valid' })
  scheduledDate: string;

  @ApiPropertyOptional({ example: 'SIM-A-31710928374', description: 'Nomor SIM A Pengemudi' })
  @IsOptional()
  @IsString()
  driverLicenseNo?: string;

  @ApiPropertyOptional({ example: 1, description: 'ID Pelanggan (jika terdaftar)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  customerId?: number;

  @ApiPropertyOptional({ example: 'Bambang Sutrisno', description: 'Nama pemohon test drive' })
  @IsOptional()
  @IsString()
  customerName?: string;

  @ApiPropertyOptional({ example: '0811987654', description: 'Nomor kontak telepon/WhatsApp' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'bambang@corp.co.id', description: 'Email pemohon' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: 'Request rute jalan tol Serpong', description: 'Catatan permintaan rute atau sales' })
  @IsOptional()
  @IsString()
  salesNotes?: string;

  @ApiPropertyOptional({ example: 3, description: 'ID Sales Advisor pendamping' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  assignedSalesId?: number;
}
