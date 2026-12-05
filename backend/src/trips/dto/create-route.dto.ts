import { IsInt, IsNumber, IsOptional, IsString, IsUUID, Length, Min } from 'class-validator';
export class CreateRouteDto {
  @IsUUID() companyId: string;
  @IsString() @Length(2, 100) originCity: string;
  @IsString() @Length(2, 100) destinationCity: string;
  @IsInt() @Min(1) estimatedDurationMin: number;
  @IsOptional() @IsNumber() @Min(0) distanceKm?: number;
}