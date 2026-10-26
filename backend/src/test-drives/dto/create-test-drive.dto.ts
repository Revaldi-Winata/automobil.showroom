import {
  IsNotEmpty,
  IsString,
  IsInt,
  IsDateString,
  IsOptional,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * Data Transfer Object untuk reservasi jadwal sesi Test Drive.
 * Mematuhi Invariant TC-DRV-01: validasi armada status AVAILABLE,
 * buffer jeda 2 jam, dan verifikasi nomor SIM A pengemudi.
 */
export class CreateTestDriveDto {
  @ApiProperty({ description: 'ID unit fisik kendaraan showroom yang akan diuji', example: 1 })
  @IsNotEmpty({ message: 'Vehicle ID wajib disertakan.' })
  @Type(() => Number)
  @IsInt({ message: 'Vehicle ID harus berupa bilangan bulat.' })
  vehicleId: number;

  @ApiPropertyOptional({
    description: 'ID master data pelanggan (wajib jika diajukan oleh staf atas nama pelanggan)',
    example: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Customer ID harus berupa bilangan bulat.' })
  customerId?: number;

  @ApiProperty({
    description: 'Waktu dan tanggal rencana pelaksanaan sesi test drive (Format ISO 8601 UTC)',
    example: '2026-11-01T10:00:00.000Z',
  })
  @IsNotEmpty({ message: 'Jadwal test drive wajib ditentukan.' })
  @IsDateString({}, { message: 'Format jadwal test drive harus berupa ISO 8601 UTC string.' })
  scheduledDate: string;

  @ApiProperty({
    description: 'Nomor Surat Izin Mengemudi (SIM A) pelanggan yang masih berlaku (Invariant TC-DRV-01)',
    example: 'SIMA-3171012345670001',
  })
  @IsNotEmpty({ message: 'Nomor SIM A pengemudi wajib dilampirkan untuk verifikasi keselamatan.' })
  @IsString({ message: 'Nomor SIM A harus berupa teks.' })
  @MinLength(5, { message: 'Nomor SIM A minimal terdiri dari 5 karakter.' })
  driverLicenseNo: string;

  @ApiPropertyOptional({ description: 'ID staf sales pendamping (opsional)', example: 4 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Assigned Sales ID harus berupa bilangan bulat.' })
  assignedSalesId?: number;
}
