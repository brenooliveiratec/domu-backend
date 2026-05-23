import { Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

type UpdateUserProfileData = {
  nome?: string;
  telefone?: string;
};

@Injectable()
export class UsersService {
  async findById(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", userId)
      .single();

    if (error || !data) {
      throw new NotFoundException("Perfil do usuário não encontrado.");
    }

    return data;
  }

  async createProfileIfNotExists(userId: string, email?: string) {
    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (existingUser) {
      return existingUser;
    }

    const { data, error } = await supabaseAdmin
      .from("users")
      .insert({
        id: userId,
        email,
        tipo: "corretor",
      })
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async updateProfile(userId: string, payload: UpdateUserProfileData) {
    const { data, error } = await supabaseAdmin
      .from("users")
      .update({
        nome: payload.nome,
        telefone: payload.telefone,
      })
      .eq("id", userId)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }
}