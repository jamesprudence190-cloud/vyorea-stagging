import { IsIn, IsNumberString, IsString, IsUUID, Length } from 'class-validator';
export class PaymentWebhookDto {
  @IsUUID() paymentId: string;
  @IsString() @Length(3, 160) providerReference: string;
  @IsIn(['SUCCESS', 'FAILED']) outcome: string;
  @IsNumberString() amount: string;
  @IsString() @Length(3, 3) currency: string;
  @IsString() @Length(64, 64) signature: string;
}