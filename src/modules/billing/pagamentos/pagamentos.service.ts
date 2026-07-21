import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../../config/supabase.config";

type CreatePagamentoData = {
  userId: string;
  assinaturaId?: string;
  mercadoPagoPaymentId?: string;
  status?: string;
  valor: number;
  dataPagamento?: string;
  payload?: Record<string, unknown>;
};

@Injectable()
export class PagamentosService {
  async findAllByUser(userId: string) {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("pagamentos")
      .select(`
        id,
  assinatura_id,
  status,
  valor,
  data_pagamento,
  created_at,
  assinatura:assinaturas(
    id,
    status,
    data_inicio,
    data_fim,
    plano:planos(
      id,
      nome,
      preco_mensal
    )
  )
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  }

  async create(payload: CreatePagamentoData) {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("pagamentos")
      .insert({
        user_id: payload.userId,
        assinatura_id: payload.assinaturaId,
        mercado_pago_payment_id: payload.mercadoPagoPaymentId,
        status: payload.status || "pending",
        valor: payload.valor,
        data_pagamento: payload.dataPagamento,
        payload: payload.payload,
      })
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }
}