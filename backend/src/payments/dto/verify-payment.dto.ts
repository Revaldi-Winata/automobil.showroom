import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum PaymentVerificationDecision {
  VERIFIED = 'VERIFIED',
  REJECTED = 'REJECTED',
}

/**
 * DTO untuk verifikasi bukti pembayaran oleh Finance Staff / Admin.
 */
export class VerifyPaymentDto {
  @ApiProperty({
    description: 'Keputusan verifikasi bukti pembayaran (VERIFIED atau REJECTED)',
    enum: PaymentVerificationDecision,
    example: PaymentVerificationDecision.VERIFIED,
  })
  @IsEnum(PaymentVerificationDecision)
  @IsNotEmpty()
  status: PaymentVerificationDecision;

  @ApiPropertyOptional({
    description: 'Catatan hasil verifikasi atau alasan penolakan slip transfer',
    example: 'Dana telah terverifikasi masuk ke rekening BCA Dealer AutoMobil.',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
