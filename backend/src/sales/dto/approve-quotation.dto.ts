import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Data Transfer Object untuk persetujuan penawaran harga oleh Sales Manager (Invariant TC-FIN-01).
 */
export class ApproveQuotationDto {
  @ApiPropertyOptional({
    description: 'Catatan persetujuan dari Sales Manager atau Administrator',
    example: 'Diskon Rp 8.000.000 disetujui karena pembelian unit tunai langsung',
  })
  @IsOptional()
  @IsString({ message: 'Catatan approval harus berupa teks.' })
  approvalNotes?: string;
}
