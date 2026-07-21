import { Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

type UpdateUserProfileData = {
  nome?: string;
  telefone?: string;
  creci?: string;
};

@Injectable()
export class UsersService {
  async findById(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("users")
      .select("id, email, nome, telefone, creci, tipo, acesso_liberado, created_at, updated_at")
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
      .select("id, email, nome, telefone, creci, tipo, acesso_liberado, created_at, updated_at")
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
      .select("id, email, nome, telefone, creci, tipo, acesso_liberado, created_at, updated_at")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async updateMe(userId: string, data: UpdateUserProfileData) {
    const { data: user, error } = await supabaseAdmin
      .from("users")
      .update({
        nome: data.nome,
        telefone: data.telefone,
        creci: data.creci,
      })
      .eq("id", userId)
      .select("id, email, nome, telefone, creci, tipo, acesso_liberado, created_at, updated_at")
      .single();

    if (error || !user) {
      throw new NotFoundException("Não foi possível atualizar o perfil.");
    }

    return user;
  }
}