import { IsIn, IsString, IsUUID, Length } from 'class-validator';

export class CreatePaymentDto {
  @IsUUID()
  reservationId: string;

  @IsIn(['CASH_AGENCY', 'BANK_TRANSFER', 'CARD', 'MTN_MOMO', 'MOOV_MONEY', 'CELTIIS'])
  provider: string;

  @IsString()
  @Length(12, 128)
  idempotencyKey: string;
}
