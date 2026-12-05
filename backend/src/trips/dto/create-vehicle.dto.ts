import { IsInt, IsString, Length, Min, Max, IsUUID } from 'class-validator';
export class CreateVehicleDto {
  @IsUUID() companyId: string;
  @IsString() @Length(2, 100) label: string;
  @IsString() @Length(2, 40) registrationNumber: string;
  @IsInt() @Min(1) @Max(100) seatCapacity: number;
}