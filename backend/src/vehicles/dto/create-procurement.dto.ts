import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ProcurementType,
  VehicleConditionType,
  BpkbLegalStatus,
  StnkStatus,
} from '@prisma/client';
import { Type } from 'class-transformer';

/**
 * DTO untuk pendaftaran manifes pengadaan unit masuk (Inbound Staging).
 */
export class CreateProcurementDto {
  @ApiProperty({
    enum: ProcurementType,
    example: ProcurementType.BRAND_NEW_FACTORY,
    description: 'Sumber asal pengadaan kendaraan',
  })
  @IsEnum(ProcurementType)
  @IsNotEmpty()
  procurementType: ProcurementType;

  @ApiProperty({
    enum: VehicleConditionType,
    example: VehicleConditionType.BRAND_NEW,
    description: 'Kondisi kendaraan (BRAND_NEW atau USED_CERTIFIED)',
  })
  @IsEnum(VehicleConditionType)
  @IsNotEmpty()
  conditionType: VehicleConditionType;

  @ApiProperty({
    example: 'PT Toyota Astra Motor / Bpk. Hendra Gunawan',
    description: 'Nama vendor, pabrikan, atau pemilik perorangan sebelumnya',
  })
  @IsString()
  @IsNotEmpty()
  vendorName: string;

  @ApiPropertyOptional({
    example: '081234567890',
    description: 'Nomor telepon/kontak vendor atau penjual',
  })
  @IsOptional()
  @IsString()
  vendorContactPhone?: string;

  @ApiPropertyOptional({ example: 'PT Derek Mandiri Perkasa', description: 'Nama ekspedisi truk towing' })
  @IsOptional()
  @IsString()
  towingExpeditionName?: string;

  @ApiPropertyOptional({ example: 'B 9182 TWW', description: 'Plat nomor truk towing pengangkut' })
  @IsOptional()
  @IsString()
  towingPlateNumber?: string;

  @ApiPropertyOptional({ example: 'Agus Santoso', description: 'Nama pengemudi truk towing' })
  @IsOptional()
  @IsString()
  towingDriverName?: string;

  @ApiPropertyOptional({ example: '085712349988', description: 'Kontak HP pengemudi truk towing' })
  @IsOptional()
  @IsString()
  towingDriverPhone?: string;

  @ApiPropertyOptional({
    example: '2026-11-02T10:00:00Z',
    description: 'Jadwal estimasi kedatangan unit fisik di showroom',
  })
  @IsOptional()
  @IsString()
  scheduledArrivalDate?: string;

  @ApiProperty({
    example: 1,
    description: 'ID master varian spesifikasi teknis mobil',
  })
  @Type(() => Number)
  @IsNumber()
  variantId: number;

  @ApiProperty({
    example: 'MHFK1234567890123',
    description: 'Nomor Rangka kendaraan (VIN)',
  })
  @IsString()
  @IsNotEmpty()
  vin: string;

  @ApiProperty({
    example: '2NR-FE-9876543',
    description: 'Nomor Mesin kendaraan',
  })
  @IsString()
  @IsNotEmpty()
  engineNumber: string;

  @ApiProperty({
    example: 'Super White II',
    description: 'Warna eksterior unit',
  })
  @IsString()
  @IsNotEmpty()
  color: string;

  @ApiProperty({
    example: 2026,
    description: 'Tahun perakitan/pembuatan kendaraan',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(1990)
  @Max(2035)
  manufactureYear: number;

  @ApiPropertyOptional({
    example: 'B 1234 SSX',
    description: 'Nomor plat polisi (jika unit bekas atau plat jalan sementara)',
  })
  @IsOptional()
  @IsString()
  plateNumber?: string;

  @ApiPropertyOptional({
    example: 0,
    description: 'Estimasi angka odometer awal (KM)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  expectedOdometer?: number;

  @ApiProperty({
    example: 320000000,
    description: 'Biaya pembelian riil / harga tebus pengadaan (HPP IDR)',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  purchaseCost: number;

  @ApiPropertyOptional({
    example: 2500000,
    description: 'Estimasi biaya rekondisi / detailing / poles sebelum siap jual (IDR)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  estimatedRepairCost?: number;

  @ApiProperty({
    example: 350000000,
    description: 'Target harga penawaran jual OTR showroom resmi (IDR)',
  })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  targetSellingPrice: number;

  @ApiPropertyOptional({
    enum: BpkbLegalStatus,
    example: BpkbLegalStatus.IN_HAND,
    description: 'Status fisik dokumen BPKB',
  })
  @IsOptional()
  @IsEnum(BpkbLegalStatus)
  bpkbStatus?: BpkbLegalStatus;

  @ApiPropertyOptional({
    enum: StnkStatus,
    example: StnkStatus.ACTIVE,
    description: 'Status keabsahan STNK',
  })
  @IsOptional()
  @IsEnum(StnkStatus)
  stnkStatus?: StnkStatus;

  @ApiPropertyOptional({
    example: '2027-05-20',
    description: 'Tanggal jatuh tempo pajak tahunan PKB',
  })
  @IsOptional()
  @IsString()
  taxExpiryDate?: string;

  @ApiPropertyOptional({
    example: 2031,
    description: 'Tahun jatuh tempo plat kaleng 5-tahunan STNK',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  plateExpiryYear?: number;

  @ApiPropertyOptional({ example: true, description: 'Ketersediaan Faktur Pembelian Asli' })
  @IsOptional()
  @IsBoolean()
  hasFakturOriginal?: boolean;

  @ApiPropertyOptional({ example: false, description: 'Ketersediaan Form A (Khusus mobil CBU impor)' })
  @IsOptional()
  @IsBoolean()
  hasFormA?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Ketersediaan Kunci Cadangan (Spare Key)' })
  @IsOptional()
  @IsBoolean()
  hasSpareKey?: boolean;

  @ApiPropertyOptional({ example: true, description: 'Ketersediaan Buku Servis & Manual Book' })
  @IsOptional()
  @IsBoolean()
  hasServiceBook?: boolean;
}
