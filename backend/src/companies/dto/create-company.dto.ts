import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateCompanyDto {
  @IsString() @Length(2, 160) name: string;
  @IsOptional() @IsString() @Length(2, 180) legalName?: string;
  @IsOptional() @IsString() @Length(2, 80) registrationNo?: string;
  @IsOptional() @Matches(/^[A-Z]{2}$/) countryCode?: string;
  @IsString() @Length(2, 100) city: string;
  @IsOptional() @IsString() @Length(3, 240) address?: string;
  @IsString() @Length(6, 30) phone: string;
  @IsEmail() email: string;
  @IsOptional() @IsString() @Length(0, 1000) description?: string;
}