import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateAgencyDto {
  @IsUUID() companyId: string;
  @IsString() @Length(2, 160) name: string;
  @IsString() @Length(2, 100) city: string;
  @IsString() @Length(3, 240) address: string;
  @IsOptional() @IsString() @Length(6, 30) phone?: string;
}