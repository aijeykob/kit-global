import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNumber,
} from 'class-validator';

export class TaskLocationDto {
  @ApiProperty({ example: 'Point', enum: ['Point'] })
  @IsIn(['Point'])
  type: 'Point';

  @ApiProperty({
    example: [30.5234, 50.4501],
    description: 'GeoJSON coordinates format: [lng, lat]',
  })
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @IsNumber({}, { each: true })
  coordinates: [number, number];
}
