import { CanActivate, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { ExecutionContext } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "../../users/entities/user.entity/user.entity";
import type { AccessTokenPayload } from "../auth.service";
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { isUUID } from "class-validator";
import { AuthSession } from "../entities/auth-session.entity";


type AuthenticatedRequest = Request & { user?: AccessTokenPayload };

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService,
        @InjectRepository(AuthSession)
        private readonly authSessionRepository: Repository<AuthSession>
    ) {}
    
    async canActivate(context: ExecutionContext): Promise<boolean>{
        const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const authorization = request.headers.authorization;

        if(!authorization){
            throw new UnauthorizedException('Authorization header is missing');
        }

        const match = authorization.match(/^Bearer (.+)$/i);
        
        if(!match){
            throw new UnauthorizedException('Invalid authorization header format');
        }

        let payload: AccessTokenPayload;
        try{
            payload = await this.jwtService.verifyAsync<AccessTokenPayload>(match[1]);
        } catch (error){
            throw new UnauthorizedException('Invalid or expired token');
        }

        if(typeof payload.sub !== 'string' || typeof payload.email !== 'string' || !Object.values(UserRole).includes(payload.role)){
            throw new UnauthorizedException('Invalid token payload');
        }
        

        if(!isUUID(payload.sid) || !isUUID(payload.jti)){   
            throw new UnauthorizedException('Invalid token payload');
        }

        const session = await this.authSessionRepository.findOne({
            where: {
                id: payload.sid,
                accessTokenJti: payload.jti,
                revokedAt: IsNull(),
                expiresAt: MoreThan(new Date()),
            },
            relations: { user: true },
        });

        if(!session){
            throw new UnauthorizedException('session is invalid, expired or revoked.');
        }
        if(session.user.id !== payload.sub || session.user.email !== payload.email || session.user.role !== payload.role){
            throw new UnauthorizedException('Token payload does not match session user');
        }
       
        request.user = payload;

        return true;

    }
    }




