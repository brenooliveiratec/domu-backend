import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";

import { Request } from "express";

import { supabaseAdmin } from "../../config/supabase.config";
import { RequestUser } from "../types/request-user.type";

type AuthenticatedRequest = Request & {
  user?: RequestUser;
};

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException("Token de autenticação não enviado.");
    }

    const [type, token] = authHeader.split(" ");

    if (type !== "Bearer" || !token) {
      throw new UnauthorizedException("Token de autenticação inválido.");
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !data.user) {
      throw new UnauthorizedException("Usuário não autenticado.");
    }

    request.user = {
      id: data.user.id,
      email: data.user.email,
      role: data.user.role,
    };

    return true;
  }
}