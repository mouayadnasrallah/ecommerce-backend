import { IsEmail, IsNotEmpty, IsString, Length, MinLength, MaxLength, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';


export class RegisterDto {
@Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
@IsNotEmpty({ message: 'First name is required' })
@IsString({ message: 'First name must be a string' })
@Length(2, 100, { message: 'First name must be between 2 and 100 characters long' })
@MinLength(2, { message: 'First name must be at least 2 characters long' })
  firstName: string

@Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
@IsNotEmpty({ message: 'Last name is required' })
@IsString({ message: 'Last name must be a string' })
@Length(2, 100, { message: 'Last name must be between 2 and 100 characters long' })
  lastName: string


@Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
@IsEmail({}, { message: 'Email must be a valid email address' })
@MaxLength(255, { message: 'Email must be at most 255 characters long' })
  email: string

@IsString({ message: 'Password must be a string' })
@MinLength(8, { message: 'Password must be at least 8 characters long' })
@MaxLength(72, { message: 'Password must be at most 72 characters long' })
  password: string

@IsOptional()
@Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
@IsString()
@Length(10, 15, { message: 'Phone number must be between 10 and 15 characters long' })
  phone?: string
}