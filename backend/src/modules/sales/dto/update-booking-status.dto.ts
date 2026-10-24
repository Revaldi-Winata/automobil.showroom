import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { BookingStatus } from '@prisma/client';

export class UpdateBookingStatusDto {
  @ApiProperty({
    enum: BookingStatus,
    example: BookingStatus.CONFIRMED,
    description: 'Status pemesanan unit mobil',
  })
  @IsNotEmpty({ message: 'status tidak boleh kosong' })
  @IsEnum(BookingStatus)
  status: BookingStatus;

  @ApiPropertyOptional({
    example: 'Pemesanan dibatalkan oleh customer, unit dikembalikan ke katalog AVAILABLE',
    description: 'Catatan alasan perubahan status',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
