import { Body, Controller, Post, Get, Req, HttpCode, UseGuards } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import { AuthService } from './auth.service';
import type { AccessTokenPayload } from './auth.service';
import { LoginDto } from './dto/login.dto';
import type { Request } from 'express';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

type AuthenticatedRequest = Request & { user: AccessTokenPayload };
@Controller('auth')
export class AuthController {

constructor(private readonly AuthService: AuthService) {}
 
@Post('register')
async register(@Body()dto: RegisterDto) {
    return this.AuthService.register(dto);
}

@HttpCode(200)
@Post('login')
async login(@Body() dto: LoginDto) {
    return this.AuthService.login(dto);
}

@UseGuards(JwtAuthGuard)
@Get('me')
async getMe(@Req() req: AuthenticatedRequest) {
    return req.user;
}
}
