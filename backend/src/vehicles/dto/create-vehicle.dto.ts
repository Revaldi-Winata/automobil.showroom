import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';
import {
  VehicleConditionType,
  BpkbLegalStatus,
  StnkStatus,
} from '@prisma/client';

export class CreateVehicleDto {
  @ApiProperty({ example: 1, description: 'ID Varian spesifikasi teknis kendaraan' })
  @IsInt()
  @IsNotEmpty()
  variantId: number;

  @ApiProperty({ example: 'MH1KF1234PK998877', description: 'Nomor Rangka (VIN) unik' })
  @IsString()
  @IsNotEmpty()
  vin: string;

  @ApiProperty({ example: 'M20A-FXS-987654', description: 'Nomor Mesin unik' })
  @IsString()
  @IsNotEmpty()
  engineNumber: string;

  @ApiPropertyOptional({ example: 'B 1234 SSX', description: 'Nomor Plat Polisi' })
  @IsString()
  @IsOptional()
  plateNumber?: string;

  @ApiProperty({ example: 'Platinum White Pearl', description: 'Warna eksterior unit' })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiPropertyOptional({ example: 0, description: 'Kilometer jarak tempuh (Odometer)' })
  @IsInt()
  @IsOptional()
  odometer?: number;

  @ApiProperty({ example: 2026, description: 'Tahun pembuatan unit fisik' })
  @IsInt()
  @IsNotEmpty()
  manufactureYear: number;

  @ApiProperty({ example: 630600000, description: 'Harga penawaran unit di showroom' })
  @IsNumber()
  @IsNotEmpty()
  price: number;

  @ApiPropertyOptional({ example: 580000000, description: 'Biaya pembelian riil / HPP unit' })
  @IsNumber()
  @IsOptional()
  purchaseCost?: number;

  @ApiPropertyOptional({
    enum: VehicleConditionType,
    example: VehicleConditionType.BRAND_NEW,
    description: 'Kategori kondisi kendaraan (BRAND_NEW atau USED_CERTIFIED)',
  })
  @IsEnum(VehicleConditionType)
  @IsOptional()
  conditionType?: VehicleConditionType;

  @ApiPropertyOptional({
    enum: BpkbLegalStatus,
    example: BpkbLegalStatus.IN_HAND,
    description: 'Status fisik BPKB',
  })
  @IsEnum(BpkbLegalStatus)
  @IsOptional()
  bpkbStatus?: BpkbLegalStatus;

  @ApiPropertyOptional({
    enum: StnkStatus,
    example: StnkStatus.ACTIVE,
    description: 'Status keabsahan STNK',
  })
  @IsEnum(StnkStatus)
  @IsOptional()
  stnkStatus?: StnkStatus;

  @ApiPropertyOptional({
    example: '2027-05-10',
    description: 'Tanggal jatuh tempo PKB tahunan',
  })
  @IsString()
  @IsOptional()
  taxAnnualExpiryDate?: string;

  @ApiPropertyOptional({
    example: 2031,
    description: 'Tahun jatuh tempo plat kaleng 5-tahunan',
  })
  @IsInt()
  @IsOptional()
  taxFiveYearExpiryYear?: number;

  @ApiPropertyOptional({
    example: 'EVEN',
    description: 'Kebijakan plat ganjil/genap (ODD / EVEN)',
  })
  @IsString()
  @IsOptional()
  platePolicy?: string;

  @ApiPropertyOptional({
    example: 'Hall A1 - Slot 04',
    description: 'Lokasi slot fisik parkir/display showroom',
  })
  @IsString()
  @IsOptional()
  yardSlotLocation?: string;

  @ApiPropertyOptional({ example: 'Unit showroom ready condition', description: 'Catatan kondisi unit' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: false, description: 'Tandai jika unit merupakan hasil trade-in' })
  @IsBoolean()
  @IsOptional()
  isTradeInStock?: boolean;

  @ApiPropertyOptional({
    example: ['https://images.unsplash.com/photo-1619767886558-efdc259cde1a'],
    description: 'Daftar URL foto kendaraan (Foto pertama akan menjadi foto utama)',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photos?: string[];
}
