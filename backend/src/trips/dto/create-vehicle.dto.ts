import { IsInt, IsString, Length, Min, Max } from 'class-validator';
export class CreateVehicleDto {
  @IsString() @Length(2, 100) companyId: string;
  @IsString() @Length(2, 100) label: string;
  @IsString() @Length(2, 40) registrationNumber: string;
  @IsInt() @Min(1) @Max(100) seatCapacity: number;
}