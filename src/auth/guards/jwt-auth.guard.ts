import { CanActivate, UnauthorizedException } from "@nestjs/common";
import type { Request } from "express";
import { ExecutionContext } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UserRole } from "../../users/entities/user.entity/user.entity";
import type { AccessTokenPayload } from "../auth.service";
import { Injectable } from '@nestjs/common';

type AuthenticatedRequest = Request & { user?: AccessTokenPayload };

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) {}
    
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
        request.user = payload;

        return true;

    
    }




}