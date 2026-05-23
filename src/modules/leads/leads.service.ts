import { Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";
import { CreateLeadDto } from "./dto/create-lead.dto";
import { UpdateLeadDto } from "./dto/update-lead.dto";

@Injectable()
export class LeadsService {
  async findAll(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .select(`
        *,
        origem:origens(*),
        status:status_funil(*),
        empreendimento:empreendimentos(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  }

  async findOne(userId: string, leadId: string) {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .select(`
        *,
        origem:origens(*),
        status:status_funil(*),
        empreendimento:empreendimentos(*)
      `)
      .eq("id", leadId)
      .eq("user_id", userId)
      .single();

    if (error || !data) {
      throw new NotFoundException("Lead não encontrado.");
    }

    return data;
  }

  async create(userId: string, dto: CreateLeadDto) {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .insert({
        user_id: userId,
        nome: dto.nome,
        telefone: dto.telefone,
        email: dto.email,
        cpf: dto.cpf,
        origem_id: dto.origem_id,
        status_id: dto.status_id,
        empreendimento_id: dto.empreendimento_id,
        empreendimento_nome: dto.empreendimento_nome,
        observacoes: dto.observacoes,
        ultima_interacao: new Date().toISOString().split("T")[0],
      })
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async update(userId: string, leadId: string, dto: UpdateLeadDto) {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .update({
        ...dto,
        updated_at: new Date().toISOString(),
      })
      .eq("id", leadId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new NotFoundException("Lead não encontrado para atualizar.");
    }

    return data;
  }

  async remove(userId: string, leadId: string) {
    const { error } = await supabaseAdmin
      .from("leads")
      .delete()
      .eq("id", leadId)
      .eq("user_id", userId);

    if (error) {
      throw error;
    }

    return {
      message: "Lead removido com sucesso.",
    };
  }
}