import { IsEmail, IsNotEmpty, IsString, Max, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';


export class LoginDto {

  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail({}, { message: 'Email must be a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  @MaxLength(255, { message: 'Email must be at most 255 characters long' })
  email: string;

  @IsString({ message: 'Password must be a string' })
  @IsNotEmpty({ message: 'Password is required' })
  @MaxLength(72, { message: 'Password must be at most 72 characters long' })
  password: string;

}
