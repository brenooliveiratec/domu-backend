import { Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

type LeadPayload = {
  cliente?: string;
  contato?: string;
  origem?: string;
  produto?: string;
  status?: string;
  obs?: string;
  data?: string;
  ultimaInteracao?: string;
};

@Injectable()
export class LeadsService {
  private async getOrCreateOrigem(userId: string, nome?: string) {
    const nomeLimpo = nome?.trim();

    if (!nomeLimpo || nomeLimpo === "Não definido") {
      return null;
    }

    const { data: existente } = await supabaseAdmin
      .from("origens")
      .select("id")
      .eq("user_id", userId)
      .ilike("nome", nomeLimpo)
      .maybeSingle();

    if (existente) return existente.id;

    const { data, error } = await supabaseAdmin
      .from("origens")
      .insert({
        user_id: userId,
        nome: nomeLimpo.toUpperCase(),
      })
      .select("id")
      .single();

    if (error) throw error;

    return data.id;
  }

  private async getOrCreateEmpreendimento(userId: string, nome?: string) {
    const nomeLimpo = nome?.trim();

    if (!nomeLimpo || nomeLimpo === "Não definido") {
      return null;
    }

    const { data: existente } = await supabaseAdmin
      .from("empreendimentos")
      .select("id")
      .eq("user_id", userId)
      .ilike("nome", nomeLimpo)
      .maybeSingle();

    if (existente) return existente.id;

    const { data, error } = await supabaseAdmin
      .from("empreendimentos")
      .insert({
        user_id: userId,
        nome: nomeLimpo,
      })
      .select("id")
      .single();

    if (error) throw error;

    return data.id;
  }

  private async getOrCreateStatus(userId: string, nome?: string) {
    const nomeLimpo = nome?.trim() || "Pré atendimento";

    const { data: existente } = await supabaseAdmin
      .from("status_funil")
      .select("id")
      .eq("user_id", userId)
      .ilike("nome", nomeLimpo)
      .maybeSingle();

    if (existente) return existente.id;

    const { data, error } = await supabaseAdmin
      .from("status_funil")
      .insert({
        user_id: userId,
        nome: nomeLimpo,
        cor: "",
        ordem: 99,
        tipo_sistema: "lead",
        proposta: nomeLimpo,
      })
      .select("id")
      .single();

    if (error) throw error;

    return data.id;
  }

  private formatLead(lead: any) {
    return {
      id: lead.id,
      data: lead.data_cadastro,
      contato: lead.telefone || "",
      cliente: lead.nome || "",
      origem: lead.origens?.nome || "Não definido",
      produto: lead.empreendimentos?.nome || "",
      status: lead.status_funil?.nome || "Pré atendimento",
      obs: lead.observacoes || "",
      ultimaInteracao: lead.ultima_interacao || lead.data_cadastro,

      email: lead.email || "",
      cpf: lead.cpf || "",

      dataVisita: "",
      resultadoVisita: "Não definido",
      novaDataVisita: "",
      numPre: "",
      vendaTorre: "",
      vendaUnidade: "",
      vendaValor: "",
      vendaBonus: "",
      vendaPerc: "",
      nf1: "",
      nfData1: "",
      pagData1: "",
      nf2: "",
      nfData2: "",
      pagData2: "",
    };
  }

  async findAllByUser(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .select(`
        id,
        nome,
        telefone,
        email,
        cpf,
        observacoes,
        data_cadastro,
        ultima_interacao,
        origens:origem_id(nome),
        status_funil:status_id(nome),
        empreendimentos:empreendimento_id(nome)
      `)
      .eq("user_id", userId)
      .order("ultima_interacao", { ascending: false });

    if (error) {
      throw error;
    }

    return (data || []).map((lead: any) => this.formatLead(lead));
  }

  async create(userId: string, body: LeadPayload) {
    const origemId = await this.getOrCreateOrigem(userId, body.origem);
    const empreendimentoId = await this.getOrCreateEmpreendimento(userId, body.produto);
    const statusId = await this.getOrCreateStatus(userId, body.status);

    const hoje = new Date().toISOString().split("T")[0];

    const { data, error } = await supabaseAdmin
      .from("leads")
      .insert({
        user_id: userId,
        origem_id: origemId,
        empreendimento_id: empreendimentoId,
        status_id: statusId,
        nome: body.cliente?.trim(),
        telefone: body.contato?.trim() || "",
        observacoes: body.obs || null,
        data_cadastro: body.data || hoje,
        ultima_interacao: body.ultimaInteracao || hoje,
      })
      .select(`
        id,
        nome,
        telefone,
        email,
        cpf,
        observacoes,
        data_cadastro,
        ultima_interacao,
        origens:origem_id(nome),
        status_funil:status_id(nome),
        empreendimentos:empreendimento_id(nome)
      `)
      .single();

    if (error) throw error;

    return this.formatLead(data);
  }

  async update(userId: string, leadId: string, body: LeadPayload) {
    const origemId = await this.getOrCreateOrigem(userId, body.origem);
    const empreendimentoId = await this.getOrCreateEmpreendimento(userId, body.produto);
    const statusId = await this.getOrCreateStatus(userId, body.status);

    const hoje = new Date().toISOString().split("T")[0];

    const { data, error } = await supabaseAdmin
      .from("leads")
      .update({
        origem_id: origemId,
        empreendimento_id: empreendimentoId,
        status_id: statusId,
        nome: body.cliente?.trim(),
        telefone: body.contato?.trim() || "",
        observacoes: body.obs || null,
        ultima_interacao: body.ultimaInteracao || hoje,
      })
      .eq("id", leadId)
      .eq("user_id", userId)
      .select(`
        id,
        nome,
        telefone,
        email,
        cpf,
        observacoes,
        data_cadastro,
        ultima_interacao,
        origens:origem_id(nome),
        status_funil:status_id(nome),
        empreendimentos:empreendimento_id(nome)
      `)
      .single();

    if (error || !data) {
      throw new NotFoundException("Lead não encontrado.");
    }

    return this.formatLead(data);
  }

  async remove(userId: string, leadId: string) {
    const { error } = await supabaseAdmin
      .from("leads")
      .delete()
      .eq("id", leadId)
      .eq("user_id", userId);

    if (error) throw error;

    return { success: true };
  }
}