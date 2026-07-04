import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../../config/supabase.config";

@Injectable()
export class PlanosService {
  async findAll() {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("planos")
      .select("*")
      .eq("ativo", true)
      .order("preco_mensal", { ascending: true });

    if (error) {
      throw error;
    }

    return data;
  }

  async findById(planoId: string) {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("planos")
      .select("*")
      .eq("id", planoId)
      .eq("ativo", true)
      .single();

    if (error) {
      throw error;
    }

    return data;
  }
}