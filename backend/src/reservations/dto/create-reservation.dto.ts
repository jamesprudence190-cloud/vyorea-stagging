import { ArrayNotEmpty, ArrayUnique, IsArray, IsString, IsUUID, Length, MaxLength } from 'class-validator';
export class CreateReservationDto {
  @IsUUID() tripId: string;
  @IsArray() @ArrayNotEmpty() @ArrayUnique() @IsString({ each: true }) @Length(1, 12, { each: true }) @MaxLength(12, { each: true }) seatNumbers: string[];
}