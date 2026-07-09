import { ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

type LeadFilters = {
  status?: string;
  excludeStatus?: string;
};

type LeadPayload = {
  email?: string;
  cpf?: string;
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

  propostaDados?: Record<string, any>;
  proposta_dados?: Record<string, any>;
};

@Injectable()
export class LeadsService {

  private async getUserAccessStatus(userId: string) {
    const { data: user, error: userError } = await supabaseAdmin
      .from("users")
      .select("acesso_liberado")
      .eq("id", userId)
      .maybeSingle();

    if (userError) {
      throw userError;
    }

    if (user?.acesso_liberado) {
      return {
        acessoLiberado: true,
        planoAtivo: true,
        limiteLeads: null,
        limiteSimulacoes: null,
      };
    }

    const hoje = new Date().toISOString().split("T")[0];

    const { data: assinatura, error: assinaturaError } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select(`
      id,
      status,
      data_fim,
      plano:planos(
        id,
        nome,
        limite_leads,
        limite_simulacoes
      )
    `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (assinaturaError) {
      throw assinaturaError;
    }

    const planoAtivo =
      assinatura?.status === "active" &&
      (!assinatura?.data_fim || assinatura.data_fim >= hoje);

    if (planoAtivo) {
      return {
        acessoLiberado: false,
        planoAtivo: true,
        limiteLeads: null,
        limiteSimulacoes: null,
      };
    }

    const { data: planoFree, error: planoFreeError } = await supabaseAdmin
      .schema("billing")
      .from("planos")
      .select("limite_leads, limite_simulacoes")
      .eq("nome", "Free")
      .eq("ativo", true)
      .single();

    if (planoFreeError) {
      throw planoFreeError;
    }

    return {
      acessoLiberado: false,
      planoAtivo: false,
      limiteLeads: planoFree?.limite_leads ?? 10,
      limiteSimulacoes: planoFree?.limite_simulacoes ?? 3,
    };
  }

  private async garantirLimiteDeLeads(userId: string) {
    const acesso = await this.getUserAccessStatus(userId);

    if (acesso.acessoLiberado || acesso.planoAtivo) {
      return;
    }

    const limiteLeads = acesso.limiteLeads ?? 10;

    const { count, error } = await supabaseAdmin
      .from("leads")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("user_id", userId);

    if (error) {
      throw error;
    }

    if ((count || 0) >= limiteLeads) {
      throw new ForbiddenException(
        `Seu plano gratuito permite até ${limiteLeads} leads. Assine um plano para cadastrar mais contatos.`,
      );
    }
  }

  private async garantirLimiteDeSimulacoes(userId: string) {
    const acesso = await this.getUserAccessStatus(userId);

    if (acesso.acessoLiberado || acesso.planoAtivo) {
      return;
    }

    const limiteSimulacoes = acesso.limiteSimulacoes ?? 3;

    const { count, error } = await supabaseAdmin
      .from("leads")
      .select("id, status_funil!inner(nome)", {
        count: "exact",
        head: true,
      })
      .eq("user_id", userId)
      .eq("status_funil.nome", "Proposta");

    if (error) {
      throw error;
    }

    if ((count || 0) >= limiteSimulacoes) {
      throw new ForbiddenException(
        `Seu plano gratuito permite até ${limiteSimulacoes} simulações de proposta. Assine um plano para gerar mais propostas.`,
      );
    }
  }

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
    const negociacao = lead.negociacaoVenda || null;

    const comissoes = negociacao?.comissoes || [];

    const parcela1 = comissoes.find((item: any) => item.parcela === 1);
    const parcela2 = comissoes.find((item: any) => item.parcela === 2);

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

      propostaDados: lead.proposta_dados || null,
      proposta_dados: lead.proposta_dados || null,

      email: lead.email || "",
      cpf: lead.cpf || "",

      dataVisita: "",
      resultadoVisita: "Não definido",
      novaDataVisita: "",

      numPre: negociacao?.numero_proposta || "",
      vendaTorre: negociacao?.torre || "",
      vendaUnidade: negociacao?.unidade || "",

      vendaValor:
        negociacao?.valor_imovel !== null && negociacao?.valor_imovel !== undefined
          ? this.formatMoney(Number(negociacao.valor_imovel))
          : "",

      vendaBonus:
        negociacao?.bonus !== null && negociacao?.bonus !== undefined
          ? this.formatMoney(Number(negociacao.bonus))
          : "",

      vendaPerc:
        negociacao?.percentual_comissao !== null &&
          negociacao?.percentual_comissao !== undefined
          ? String(negociacao.percentual_comissao)
          : "",

      nf1: parcela1?.nota_fiscal || "",
      nfData1: parcela1?.data_nf || "",
      pagData1: parcela1?.data_pagamento || "",

      nf2: parcela2?.nota_fiscal || "",
      nfData2: parcela2?.data_nf || "",
      pagData2: parcela2?.data_pagamento || "",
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

  private formatMoney(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  private async sincronizarVendaComFinanceiro(
    userId: string,
    leadId: string,
    body: LeadPayload,
    empreendimentoId: string | null,
    statusId: string | null,
  ) {
    if ((body.status || "").trim().toLowerCase() !== "venda") {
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
      .select("id, data_fechamento")
      .eq("user_id", userId)
      .eq("lead_id", leadId)
      .maybeSingle();

    if (buscaError) {
      throw buscaError;
    }

    let negociacaoId = negociacaoExistente?.id;

    if (negociacaoExistente?.data_fechamento) {
      negociacaoPayload.data_fechamento = negociacaoExistente.data_fechamento;
    }

    let comissoesExistentes: any[] = [];

    if (negociacaoId) {
      const { data, error } = await supabaseAdmin
        .from("comissoes")
        .select("parcela, nota_fiscal, data_nf, data_pagamento, status")
        .eq("user_id", userId)
        .eq("negociacao_id", negociacaoId);

      if (error) {
        throw error;
      }

      comissoesExistentes = data || [];
    }

    const comissaoPorParcela = new Map(
      comissoesExistentes.map((comissao) => [
        Number(comissao.parcela),
        comissao,
      ]),
    );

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

    const parcela1Existente = comissaoPorParcela.get(1);
    const parcela2Existente = comissaoPorParcela.get(2);

    const comissoesPayload = [
      {
        user_id: userId,
        negociacao_id: negociacaoId,
        parcela: 1,
        valor: metadeComissao + bonus,
        bonus,
        nota_fiscal: body.nf1 || parcela1Existente?.nota_fiscal || null,
        data_nf: body.nfData1 || parcela1Existente?.data_nf || null,
        data_pagamento: parcela1Existente?.data_pagamento || null,
        status: parcela1Existente?.data_pagamento
          ? "pago"
          : parcela1Existente?.status || "pendente",
      },
      {
        user_id: userId,
        negociacao_id: negociacaoId,
        parcela: 2,
        valor: metadeComissao,
        bonus: 0,
        nota_fiscal: body.nf2 || parcela2Existente?.nota_fiscal || null,
        data_nf: body.nfData2 || parcela2Existente?.data_nf || null,
        data_pagamento: parcela2Existente?.data_pagamento || null,
        status: parcela2Existente?.data_pagamento
          ? "pago"
          : parcela2Existente?.status || "pendente",
      },
    ];

    const { error: comissoesError } = await supabaseAdmin
      .from("comissoes")
      .insert(comissoesPayload);

    if (comissoesError) {
      throw comissoesError;
    }
  }

  async findAllByUser(userId: string, filters: LeadFilters = {}) {
    let query = supabaseAdmin
      .from("leads")
      .select(`
      id,
      nome,
      telefone,
      email,
      cpf,
      observacoes,
      proposta_dados,
      data_cadastro,
      ultima_interacao,
      origem_id,
      status_id,
      empreendimento_id,
      origens:origem_id(nome),
      status_funil:status_id!inner(nome),
      empreendimentos:empreendimento_id(nome)
    `)
      .eq("user_id", userId)
      .order("ultima_interacao", { ascending: false });

    if (filters.status) {
      query = query.eq("status_funil.nome", filters.status);
    }

    if (filters.excludeStatus) {
      query = query.neq("status_funil.nome", filters.excludeStatus);
    }

    const { data: leads, error: leadsError } = await query;

    if (leadsError) {
      throw leadsError;
    }

    const leadIds = (leads || []).map((lead: any) => lead.id);

    if (leadIds.length === 0) {
      return [];
    }

    const { data: negociacoes, error: negociacoesError } = await supabaseAdmin
      .from("negociacoes")
      .select(`
      id,
      lead_id,
      numero_proposta,
      status,
      torre,
      unidade,
      valor_imovel,
      percentual_comissao,
      valor_comissao,
      bonus,
      data_fechamento,
      observacoes
    `)
      .eq("user_id", userId)
      .in("lead_id", leadIds);

    if (negociacoesError) {
      throw negociacoesError;
    }

    const negociacaoIds = (negociacoes || []).map((negociacao: any) => negociacao.id);

    let comissoes: any[] = [];

    if (negociacaoIds.length > 0) {
      const { data: comissoesData, error: comissoesError } = await supabaseAdmin
        .from("comissoes")
        .select(`
        id,
        negociacao_id,
        parcela,
        valor,
        bonus,
        nota_fiscal,
        data_nf,
        data_pagamento,
        status
      `)
        .eq("user_id", userId)
        .in("negociacao_id", negociacaoIds);

      if (comissoesError) {
        throw comissoesError;
      }

      comissoes = comissoesData || [];
    }

    const comissoesPorNegociacao = new Map<string, any[]>();

    comissoes.forEach((comissao: any) => {
      const lista = comissoesPorNegociacao.get(comissao.negociacao_id) || [];
      lista.push(comissao);
      comissoesPorNegociacao.set(comissao.negociacao_id, lista);
    });

    const negociacoesPorLead = new Map<string, any>();

    (negociacoes || []).forEach((negociacao: any) => {
      negociacoesPorLead.set(negociacao.lead_id, {
        ...negociacao,
        comissoes: comissoesPorNegociacao.get(negociacao.id) || [],
      });
    });

    return (leads || []).map((lead: any) => {
      return this.formatLead({
        ...lead,
        negociacaoVenda: negociacoesPorLead.get(lead.id) || null,
      });
    });
  }

  async findOneByUser(userId: string, leadId: string) {
    const { data: lead, error: leadError } = await supabaseAdmin
      .from("leads")
      .select(`
      id,
      nome,
      telefone,
      email,
      cpf,
      observacoes,
      proposta_dados,
      data_cadastro,
      ultima_interacao,
      origem_id,
      status_id,
      empreendimento_id,
      origens:origem_id(nome),
      status_funil:status_id!inner(nome),
      empreendimentos:empreendimento_id(nome)
    `)
      .eq("id", leadId)
      .eq("user_id", userId)
      .maybeSingle();

    if (leadError) {
      throw leadError;
    }

    if (!lead) {
      throw new NotFoundException("Lead não encontrado.");
    }

    const { data: negociacoes, error: negociacoesError } = await supabaseAdmin
      .from("negociacoes")
      .select(`
      id,
      lead_id,
      numero_proposta,
      status,
      torre,
      unidade,
      valor_imovel,
      percentual_comissao,
      valor_comissao,
      bonus,
      data_fechamento,
      observacoes
    `)
      .eq("user_id", userId)
      .eq("lead_id", leadId);

    if (negociacoesError) {
      throw negociacoesError;
    }

    const negociacaoIds = (negociacoes || []).map(
      (negociacao: any) => negociacao.id,
    );

    let comissoes: any[] = [];

    if (negociacaoIds.length > 0) {
      const { data: comissoesData, error: comissoesError } = await supabaseAdmin
        .from("comissoes")
        .select(`
        id,
        negociacao_id,
        parcela,
        valor,
        bonus,
        nota_fiscal,
        data_nf,
        data_pagamento,
        status
      `)
        .eq("user_id", userId)
        .in("negociacao_id", negociacaoIds);

      if (comissoesError) {
        throw comissoesError;
      }

      comissoes = comissoesData || [];
    }

    const comissoesPorNegociacao = new Map<string, any[]>();

    comissoes.forEach((comissao: any) => {
      const lista = comissoesPorNegociacao.get(comissao.negociacao_id) || [];
      lista.push(comissao);
      comissoesPorNegociacao.set(comissao.negociacao_id, lista);
    });

    let negociacaoVenda: any = null;

    (negociacoes || []).forEach((negociacao: any) => {
      negociacaoVenda = {
        ...negociacao,
        comissoes: comissoesPorNegociacao.get(negociacao.id) || [],
      };
    });

    return this.formatLead({
      ...lead,
      negociacaoVenda,
    });
  }

  private limparNumeros(value?: string) {
    return String(value || "").replace(/\D/g, "");
  }

  private async garantirLeadUnico(
    userId: string,
    body: LeadPayload,
    leadIdIgnorado?: string,
  ) {
    const telefone = this.limparNumeros(body.contato);
    const cpf = this.limparNumeros(body.cpf);

    if (!telefone && !cpf) return;

    const { data, error } = await supabaseAdmin
      .from("leads")
      .select("id, telefone, cpf")
      .eq("user_id", userId);

    if (error) throw error;

    let telefoneDuplicado = false;
    let cpfDuplicado = false;

    for (const lead of data || []) {
      if (String(lead.id) === String(leadIdIgnorado)) continue;

      const telefoneExistente = this.limparNumeros(lead.telefone);
      const cpfExistente = this.limparNumeros(lead.cpf);

      if (telefone && telefoneExistente === telefone) {
        telefoneDuplicado = true;
      }

      if (cpf && cpfExistente === cpf) {
        cpfDuplicado = true;
      }
    }

    if (telefoneDuplicado && cpfDuplicado) {
      throw new ConflictException(
        "Já existe contato salvo com esse CPF e telefone.",
      );
    }

    if (cpfDuplicado) {
      throw new ConflictException(
        "Já existe contato salvo com esse CPF.",
      );
    }

    if (telefoneDuplicado) {
      throw new ConflictException(
        "Já existe contato salvo com esse telefone.",
      );
    }
  }

  async create(userId: string, body: LeadPayload) {
    const statusNormalizado = (body.status || "").trim().toLowerCase();
    await this.garantirLeadUnico(userId, body);

    if (statusNormalizado === "proposta") {
      await this.garantirLimiteDeSimulacoes(userId);
    } else {
      await this.garantirLimiteDeLeads(userId);
    }

    const origemId = await this.getOrCreateOrigem(userId, body.origem);
    const empreendimentoId = await this.getOrCreateEmpreendimento(userId, body.produto);
    const statusId = await this.getOrCreateStatus(userId, body.status);

    const hoje = new Date().toISOString().split("T")[0];

    const { data, error } = await supabaseAdmin
      .from("leads")
      .insert({
        email: body.email?.trim() || null,
        cpf: body.cpf?.trim() || null,
        user_id: userId,
        origem_id: origemId,
        empreendimento_id: empreendimentoId,
        status_id: statusId,
        nome: body.cliente?.trim(),
        telefone: body.contato?.trim() || "",
        observacoes: body.obs || null,
        proposta_dados: body.propostaDados ?? body.proposta_dados ?? null,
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
        proposta_dados,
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
    await this.garantirLeadUnico(userId, body, leadId);
    const origemId = await this.getOrCreateOrigem(userId, body.origem);
    const empreendimentoId = await this.getOrCreateEmpreendimento(userId, body.produto);
    const statusId = await this.getOrCreateStatus(userId, body.status);

    const hoje = new Date().toISOString().split("T")[0];

    const leadPayload: any = {
      email: body.email?.trim() || null,
      cpf: body.cpf?.trim() || null,
      origem_id: origemId,
      empreendimento_id: empreendimentoId,
      status_id: statusId,
      nome: body.cliente?.trim(),
      telefone: body.contato?.trim() || "",
      observacoes: body.obs || null,
      ultima_interacao: body.ultimaInteracao || hoje,
    };

    if (body.propostaDados !== undefined || body.proposta_dados !== undefined) {
      leadPayload.proposta_dados =
        body.propostaDados ?? body.proposta_dados ?? null;
    }

    const { data, error } = await supabaseAdmin
      .from("leads")
      .update(leadPayload)


      .eq("id", leadId)
      .eq("user_id", userId)
      .select(`
        id,
        nome,
        telefone,
        email,
        cpf,
        observacoes,
        proposta_dados,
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