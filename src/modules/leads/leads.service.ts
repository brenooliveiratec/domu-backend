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

  numPre?: string;
  vendaTorre?: string;
  vendaUnidade?: string;
  vendaValor?: string;
  vendaBonus?: string;
  vendaPerc?: string;

  nf1?: string;
  nfData1?: string;
  pagData1?: string;

  nf2?: string;
  nfData2?: string;
  pagData2?: string;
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

  private parseMoney(value?: string) {
  if (!value) return 0;

  const cleaned = String(value)
    .replace("R$", "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  const parsed = Number(cleaned);

  return Number.isFinite(parsed) ? parsed : 0;
}

private parsePercent(value?: string) {
  if (!value) return 0;

  const parsed = Number(String(value).replace(",", "."));

  return Number.isFinite(parsed) ? parsed : 0;
}

private async sincronizarVendaComFinanceiro(
  userId: string,
  leadId: string,
  body: LeadPayload,
  empreendimentoId: string | null,
  statusId: string | null,
) {
  if (body.status !== "Venda") {
    return;
  }

  const valorImovel = this.parseMoney(body.vendaValor);
  const bonus = this.parseMoney(body.vendaBonus);
  const percentualComissao = this.parsePercent(body.vendaPerc);
  const valorComissao = valorImovel * (percentualComissao / 100);

  const hoje = new Date().toISOString().split("T")[0];

  const negociacaoPayload = {
    user_id: userId,
    lead_id: leadId,
    empreendimento_id: empreendimentoId,
    status_id: statusId,
    numero_proposta: body.numPre || null,
    status: "venda",
    torre: body.vendaTorre || null,
    unidade: body.vendaUnidade || null,
    valor_imovel: valorImovel,
    entrada: 0,
    saldo_devedor: null,
    quantidade_parcelas: null,
    valor_parcela: null,
    regime_correcao: null,
    percentual_comissao: percentualComissao,
    valor_comissao: valorComissao,
    bonus,
    data_fechamento: hoje,
    observacoes: body.obs || null,
  };

  const { data: negociacaoExistente, error: buscaError } = await supabaseAdmin
    .from("negociacoes")
    .select("id")
    .eq("user_id", userId)
    .eq("lead_id", leadId)
    .maybeSingle();

  if (buscaError) {
    throw buscaError;
  }

  let negociacaoId = negociacaoExistente?.id;

  if (negociacaoId) {
    const { error: updateError } = await supabaseAdmin
      .from("negociacoes")
      .update(negociacaoPayload)
      .eq("id", negociacaoId)
      .eq("user_id", userId);

    if (updateError) {
      throw updateError;
    }
  } else {
    const { data: novaNegociacao, error: insertError } = await supabaseAdmin
      .from("negociacoes")
      .insert(negociacaoPayload)
      .select("id")
      .single();

    if (insertError) {
      throw insertError;
    }

    negociacaoId = novaNegociacao.id;
  }

  const { error: deleteComissoesError } = await supabaseAdmin
    .from("comissoes")
    .delete()
    .eq("user_id", userId)
    .eq("negociacao_id", negociacaoId);

  if (deleteComissoesError) {
    throw deleteComissoesError;
  }

  const metadeComissao = valorComissao / 2;

  const comissoesPayload = [
    {
      user_id: userId,
      negociacao_id: negociacaoId,
      parcela: 1,
      valor: metadeComissao + bonus,
      bonus,
      nota_fiscal: body.nf1 || null,
      data_nf: body.nfData1 || null,
      data_pagamento: body.pagData1 || null,
      status: body.pagData1 ? "pago" : "pendente",
    },
    {
      user_id: userId,
      negociacao_id: negociacaoId,
      parcela: 2,
      valor: metadeComissao,
      bonus: 0,
      nota_fiscal: body.nf2 || null,
      data_nf: body.nfData2 || null,
      data_pagamento: body.pagData2 || null,
      status: body.pagData2 ? "pago" : "pendente",
    },
  ];

  const { error: comissoesError } = await supabaseAdmin
    .from("comissoes")
    .insert(comissoesPayload);

  if (comissoesError) {
    throw comissoesError;
  }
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

await this.sincronizarVendaComFinanceiro(
  userId,
  data.id,
  body,
  empreendimentoId,
  statusId,
);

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

    await this.sincronizarVendaComFinanceiro(
  userId,
  data.id,
  body,
  empreendimentoId,
  statusId,
);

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