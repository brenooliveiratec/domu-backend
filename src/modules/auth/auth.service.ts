import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

@Injectable()
export class AuthService {
  async getUserById(userId: string) {
    const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);

    if (error) {
      throw error;
    }

    return {
      id: data.user.id,
      email: data.user.email,
      emailConfirmedAt: data.user.email_confirmed_at,
      createdAt: data.user.created_at,
    };
  }
}