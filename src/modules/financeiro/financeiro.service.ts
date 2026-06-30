import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

type Comissao = {
  id: string;
  user_id: string;
  negociacao_id?: string;
  negociacoes_id?: string;
  parcela: number;
  valor: number;
  bonus: number;
  nota_fiscal: string | null;
  data_nf: string | null;
  data_pagamento: string | null;
  status: string;
  created_at: string;
};

type NegociacaoVenda = {
  id: string;
  user_id: string;
  status: string;
  valor_imovel: number;
  valor_comissao: number | null;
  percentual_comissao: number | null;
  bonus: number | null;
  data_fechamento: string | null;
  created_at: string;
};

@Injectable()
export class FinanceiroService {
  async resumo(userId: string) {
    const { data: negociacoes, error: negociacoesError } = await supabaseAdmin
      .from("negociacoes")
      .select("id, valor_imovel, status")
      .eq("user_id", userId)
      .eq("status", "venda");

    if (negociacoesError) {
      throw negociacoesError;
    }

    const vendas = (negociacoes || []) as NegociacaoVenda[];

    const { data: comissoes, error: comissoesError } = await supabaseAdmin
      .from("comissoes")
      .select("id, valor, data_pagamento")
      .eq("user_id", userId);

    if (comissoesError) {
      throw comissoesError;
    }

    const parcelas = (comissoes || []) as Comissao[];

    const totalVendas = vendas.length;

    const vgvTotal = vendas.reduce((total, item) => {
      return total + Number(item.valor_imovel || 0);
    }, 0);

    const comissaoTotal = parcelas.reduce((total, item) => {
      return total + Number(item.valor || 0);
    }, 0);

    const recebido = parcelas.reduce((total, item) => {
      if (item.data_pagamento) {
        return total + Number(item.valor || 0);
      }

      return total;
    }, 0);

    const aReceber = parcelas.reduce((total, item) => {
      if (!item.data_pagamento) {
        return total + Number(item.valor || 0);
      }

      return total;
    }, 0);

    return {
      totalVendas,
      vgvTotal,
      comissaoTotal,
      recebido,
      aReceber,
    };
  }

  async listarComissoes(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("comissoes")
      .select(`
        *,
        negociacao:negociacoes(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  }

  async listarVendas(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("negociacoes")
      .select(`
        *,
        lead:leads(*),
        empreendimento:empreendimentos(*),
        comissoes(*)
      `)
      .eq("user_id", userId)
      .eq("status", "venda")
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  }

  async darBaixaComissao(
    userId: string,
    comissaoId: string,
    body: {
      nota_fiscal?: string;
      data_nf?: string;
      data_pagamento?: string;
    },
  ) {
    const hoje = new Date().toISOString().split("T")[0];

    const { data, error } = await supabaseAdmin
      .from("comissoes")
      .update({
        nota_fiscal: body.nota_fiscal || null,
        data_nf: body.data_nf || hoje,
        data_pagamento: body.data_pagamento || hoje,
        status: "pago",
      })
      .eq("id", comissaoId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }
}