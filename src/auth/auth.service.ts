import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { IsNull, MoreThan, QueryFailedError, Repository } from 'typeorm';
import { UsersService } from '../users/users.service';
import { User, UserRole } from '../users/entities/user.entity/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { AuthSession } from './entities/auth-session.entity';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  sid: string;
  jti: string;
}

function toPublicUser(user: User) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

@Injectable()
export class AuthService {
  
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,


    @InjectRepository(AuthSession)
    private readonly authSessionRepository: Repository<AuthSession>,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.usersService.findByEmail(dto.email);

    if (existingUser) {
      throw new ConflictException('An account with this email already exists.');
    }
    if(Buffer.byteLength(dto.password, 'utf-8') > 72) {
      throw new BadRequestException('Password must be at most 72 bytes long');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    let user: User;

    try {
      user = await this.usersService.create({
        firstName: dto.firstName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone ?? '',
        passwordHash,
      });
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          'An account with this email already exists.',
        );
      }

      throw error;
    }

    return this.createAuthResponse(user);
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if(Buffer.byteLength(dto.password, 'utf-8') > 72) {
      throw new BadRequestException('Password must be at most 72 bytes long');
    }
    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.createAuthResponse(user);
  }
  private async createAccessToken(user: User, sessionId: string, jti: string): Promise<string>{
    const payload: AccessTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      sid: sessionId,
      jti,

    };

    const accessToken = await this.jwtService.signAsync(payload);
    return accessToken;
  }

  private async createAuthResponse(user: User) {
    const { refreshToken, session } = await this.createAuthSession(user.id);
    if(!session.accessTokenJti){
      throw new InternalServerErrorException('new auth session is missing its access token id');
    }
    const accessToken = await this.createAccessToken(user, session.id, session.accessTokenJti);
    
    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      user: toPublicUser(user),
    };
  }

  async createAuthSession(
    userId: string,
  ): Promise<{ refreshToken: string; session: AuthSession }> {
   
    const refreshToken = this.generateRefreshToken();
    const refreshTokenHash = this.hashToken(refreshToken);
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const jti = randomUUID();
    const session = this.authSessionRepository.create({
      tokenHash: refreshTokenHash,
      expiresAt,
      accessTokenJti: jti,
      user: { id: userId },

    });
    await this.authSessionRepository.save(session);
    return {refreshToken, session};
  }

  private generateRefreshToken(): string { 
    return randomBytes(64).toString('hex');
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
    
  }

  async refreshToken(oldRefreshToken: string) {
    const refreshTokenHash = this.hashToken(oldRefreshToken);
    const session = await this.authSessionRepository.findOne({
      where: { tokenHash: refreshTokenHash },
      relations: { user: true },
    });

    const now = new Date();
    if (!session) {
      throw new UnauthorizedException('Invalid refresh token.');
    }
    if (session.revokedAt !== null || session.expiresAt <= now) {
      throw new UnauthorizedException('Refresh token has expired or been revoked.');
    }
    const newRefreshToken = await this.generateRefreshToken();
    const newRefreshTokenHash = await this.hashToken(newRefreshToken);
    const newJti = randomUUID();
    const newExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    
    const rotateResult = await this.authSessionRepository.update(
      {
        tokenHash: refreshTokenHash,
        id: session.id,
        revokedAt: IsNull(),
        expiresAt: MoreThan(now),
      },
      { tokenHash: newRefreshTokenHash, accessTokenJti: newJti, expiresAt: newExpiresAt }
    );
    if(rotateResult.affected !== 1) {
      throw new UnauthorizedException('Failed to update refresh token.');
    }
    const newAccessToken = await this.createAccessToken(session.user, session.id, newJti);


    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      tokenType: 'Bearer',
      expiresIn: 900,
      user: toPublicUser(session.user),
    };
  }

  
  async logout(refreshToken: string) {
    const refreshTokenHash = this.hashToken(refreshToken);
    const now = new Date();
    const resullt = await this.authSessionRepository.update(
      { tokenHash: refreshTokenHash,
        revokedAt: IsNull(),
       },
      { revokedAt: now,
       }
    );
    if(resullt.affected !== 1) {
      throw new UnauthorizedException('Invalid refresh token or session already revoked.');
    }
    return { message: 'Logged out successfully' };
  }
}