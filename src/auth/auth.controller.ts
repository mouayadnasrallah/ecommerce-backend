import { Body, Controller, Post, Get, Req, HttpCode, UseGuards, HttpStatus } from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import { AuthService } from './auth.service';
import type { AccessTokenPayload } from './auth.service';
import { LoginDto } from './dto/login.dto';
import type { Request } from 'express';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RefreshTokenDto } from './dto/refresh-token.dto';

type AuthenticatedRequest = Request & { user: AccessTokenPayload };
@Controller('auth')
export class AuthController {

constructor(private readonly authService: AuthService) {}
 
@Post('register')
async register(@Body()dto: RegisterDto) {
    return this.authService.register(dto);
}

@HttpCode(200)
@Post('login')
async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
}

@UseGuards(JwtAuthGuard)
@Get('me')
async getMe(@Req() req: AuthenticatedRequest) {
    return req.user;
}


@Post('logout')
@HttpCode(HttpStatus.OK)
async logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
}


@Post('refresh')
@HttpCode(HttpStatus.OK)
async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken);
}

}
