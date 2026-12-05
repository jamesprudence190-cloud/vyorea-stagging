import { IsIn, IsString, IsUUID, Length } from 'class-validator';
export class CreatePaymentDto {
  @IsUUID() reservationId: string;
  @IsIn(['MTN_MOMO', 'MOOV_MONEY', 'CELTIIS', 'CARD']) provider: string;
  @IsString() @Length(12, 128) idempotencyKey: string;
}