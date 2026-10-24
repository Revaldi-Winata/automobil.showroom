import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CompleteTestDriveDto {
  @ApiProperty({
    example: 'Smooth driving experience, customer likes suspension',
    description: 'Tanggapan dan ulasan konsumen setelah uji berkendara',
  })
  @IsNotEmpty({ message: 'customerFeedback tidak boleh kosong' })
  @IsString()
  customerFeedback: string;

  @ApiPropertyOptional({
    example: 'Prospect is highly motivated to proceed to quotation',
    description: 'Catatan internal sales advisor',
  })
  @IsOptional()
  @IsString()
  salesNotes?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Opsi untuk langsung mengarahkan lead ke tahapan Quotation',
  })
  @IsOptional()
  @IsBoolean()
  proceedToQuotation?: boolean;
}
