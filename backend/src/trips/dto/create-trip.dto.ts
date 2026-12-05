import { IsDateString, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from 'class-validator';
export class CreateTripDto {
  @IsUUID() routeId: string;
  @IsUUID() vehicleId: string;
  @IsDateString() departureAt: string;
  @IsDateString() arrivalAt: string;
  @IsNumber() @Min(0) price: number;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
}