import { BadRequestException, Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../../config/supabase.config";
import { AssinaturasService } from "../assinaturas/assinaturas.service";

type CriarAssinaturaPayload = {
  userId: string;
  email?: string;
  planoId: string;
};

type Plano = {
  id: string;
  nome: string;
  preco_mensal: number;
};

@Injectable()
export class MercadoPagoService {
  private readonly accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;

  constructor(private readonly assinaturasService: AssinaturasService) { }

  async criarAssinatura(payload: CriarAssinaturaPayload) {
    if (!this.accessToken) {
      throw new BadRequestException("Token do Mercado Pago não configurado.");
    }

    if (!payload.email) {
      throw new BadRequestException("Usuário sem e-mail cadastrado.");
    }

    const plano = await this.buscarPlano(payload.planoId);

    const assinaturaPendente = await this.assinaturasService.createPending({
      userId: payload.userId,
      planoId: payload.planoId,
    });

    const payerEmail =
      process.env.MERCADO_PAGO_TEST_PAYER_EMAIL || payload.email;

    console.log("MP criar assinatura", {
      plano: plano.nome,
      valor: Number(plano.preco_mensal),
      payerEmail,
      hasTestPayer: Boolean(process.env.MERCADO_PAGO_TEST_PAYER_EMAIL),
      frontendUrl: process.env.FRONTEND_URL,
    });

    const response = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reason: `DOMU - ${plano.nome}`,
        external_reference: assinaturaPendente.id,
        payer_email: payerEmail,
        back_url: process.env.FRONTEND_URL,
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: Number(plano.preco_mensal),
          currency_id: "BRL",
        },
        status: "pending",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new BadRequestException({
        message: "Erro ao criar assinatura no Mercado Pago.",
        mercadoPago: data,
      });
    }

    await this.assinaturasService.updateStatusById(
      assinaturaPendente.id,
      "pending",
      data.id,
    );

    return {
      assinatura_id: assinaturaPendente.id,
      mercado_pago_preapproval_id: data.id,
      init_point: data.init_point,
      sandbox_init_point: data.sandbox_init_point,
      status: data.status,
    };
  }

  async criarPagamentoPix(payload: CriarAssinaturaPayload) {
    if (!this.accessToken) {
      throw new BadRequestException("Token do Mercado Pago não configurado.");
    }

    const plano = await this.buscarPlano(payload.planoId);

    const nomePlano = plano.nome.toLowerCase();

    if (!nomePlano.includes("mensal")) {
      throw new BadRequestException(
        "No momento, apenas o plano mensal está disponível para pagamento.",
      );
    }

    const quantidadeMeses = 1;
    const valorTotal = Number(plano.preco_mensal);

    if (valorTotal <= 0) {
      throw new BadRequestException(
        "Plano gratuito não pode gerar pagamento.",
      );
    }

    const assinaturaPendente = await this.assinaturasService.createPending({
      userId: payload.userId,
      planoId: payload.planoId,
    });

    const frontendUrl =
      process.env.FRONTEND_URL || "https://domu-imob.app.br";

    const backendUrl =
      process.env.API_PUBLIC_URL ||
      "https://domu-backend-production.up.railway.app";

    const notificationUrl = `${backendUrl}/billing/mercado-pago/webhook`;

    const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        items: [
          {
            title: `DOMU - Plano ${plano.nome}`,
            description: "Pagamento único válido por 30 dias de acesso.",
            quantity: 1,
            currency_id: "BRL",
            unit_price: valorTotal,
          },
        ],

        external_reference: assinaturaPendente.id,

        metadata: {
          assinatura_id: assinaturaPendente.id,
          plano_id: payload.planoId,
          plano: plano.nome,
          quantidade_meses: quantidadeMeses,
          user_id: payload.userId,
        },

        notification_url: notificationUrl,

        back_urls: {
          success: `${frontendUrl}/planos?pagamento=aprovado&assinatura_id=${assinaturaPendente.id}`,
          failure: `${frontendUrl}/planos?pagamento=falhou&assinatura_id=${assinaturaPendente.id}`,
          pending: `${frontendUrl}/planos?pagamento=pendente&assinatura_id=${assinaturaPendente.id}`,
        },

        auto_return: "approved",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new BadRequestException({
        message: "Erro ao criar checkout no Mercado Pago.",
        mercadoPago: data,
      });
    }

    const { error: pagamentoError } = await supabaseAdmin
      .schema("billing")
      .from("pagamentos")
      .insert({
        user_id: payload.userId,
        assinatura_id: assinaturaPendente.id,
        status: "pending",
        valor: valorTotal,
        payload: {
          tipo: "checkout_preference",
          mercado_pago_preference_id: data.id,
          init_point: data.init_point,
          sandbox_init_point: data.sandbox_init_point,
          raw: data,
        },
      });

    if (pagamentoError) {
      throw new BadRequestException({
        message: "Checkout criado, mas erro ao registrar pagamento pendente.",
        supabase: pagamentoError,
      });
    }

    return {
      assinatura_id: assinaturaPendente.id,
      mercado_pago_preference_id: data.id,
      status: "pending",
      valor_total: valorTotal,

      ticket_url: data.init_point || data.sandbox_init_point,

      init_point: data.init_point,
      sandbox_init_point: data.sandbox_init_point,
    };
  }

  async consultarAssinatura(preapprovalId: string) {
    if (!this.accessToken) {
      throw new BadRequestException("Token do Mercado Pago não configurado.");
    }

    const response = await fetch(
      `https://api.mercadopago.com/preapproval/${preapprovalId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new BadRequestException({
        message: "Erro ao consultar assinatura no Mercado Pago.",
        mercadoPago: data,
      });
    }

    return data;
  }

  async processarWebhookMercadoPago(body: any, query: any) {
    console.log("Webhook Mercado Pago recebido:", {
      body,
      query,
    });

    const paymentId =
      body?.data?.id ||
      query?.["data.id"] ||
      query?.id ||
      body?.id;

    const topic =
      body?.type ||
      body?.topic ||
      query?.type ||
      query?.topic;

    if (!paymentId) {
      console.log("Webhook Mercado Pago sem paymentId.");
      return;
    }

    if (topic && topic !== "payment") {
      console.log("Webhook ignorado, tópico diferente de payment:", topic);
      return;
    }

    if (!this.accessToken) {
      console.log("Token do Mercado Pago não configurado.");
      return;
    }

    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const payment = await response.json();

    if (!response.ok) {
      console.error("Erro ao consultar pagamento no Mercado Pago:", payment);
      return;
    }

    console.log("Pagamento Mercado Pago consultado:", {
      id: payment.id,
      status: payment.status,
      external_reference: payment.external_reference,
      transaction_amount: payment.transaction_amount,
      payment_method_id: payment.payment_method_id,
    });

    const assinaturaId = payment.external_reference;

    if (!assinaturaId) {
      console.log("Pagamento sem external_reference/assinaturaId.");
      return;
    }

    const { data: assinatura, error: assinaturaError } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select("id, user_id, plano_id, status")
      .eq("id", assinaturaId)
      .single();

    if (assinaturaError || !assinatura) {
      console.error("Assinatura não encontrada para o pagamento:", {
        assinaturaId,
        assinaturaError,
      });
      return;
    }

    const pagamentoPayload = {
      user_id: assinatura.user_id,
      assinatura_id: assinatura.id,
      mercado_pago_payment_id: String(payment.id),
      status: payment.status,
      valor: Number(payment.transaction_amount || 0),
      data_pagamento:
        payment.status === "approved"
          ? new Date().toISOString()
          : null,
      payload: payment,
    };

    const { data: pagamentoExistente } = await supabaseAdmin
      .schema("billing")
      .from("pagamentos")
      .select("id")
      .eq("mercado_pago_payment_id", String(payment.id))
      .maybeSingle();

    if (pagamentoExistente) {
      const { error: updatePagamentoError } = await supabaseAdmin
        .schema("billing")
        .from("pagamentos")
        .update(pagamentoPayload)
        .eq("id", pagamentoExistente.id);

      if (updatePagamentoError) {
        console.error("Erro ao atualizar pagamento:", updatePagamentoError);
        return;
      }
    } else {
      const { data: pagamentoPendente } = await supabaseAdmin
        .schema("billing")
        .from("pagamentos")
        .select("id")
        .eq("assinatura_id", assinatura.id)
        .is("mercado_pago_payment_id", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (pagamentoPendente) {
        const { error: updatePendenteError } = await supabaseAdmin
          .schema("billing")
          .from("pagamentos")
          .update(pagamentoPayload)
          .eq("id", pagamentoPendente.id);

        if (updatePendenteError) {
          console.error(
            "Erro ao atualizar pagamento pendente:",
            updatePendenteError,
          );
          return;
        }
      } else {
        const { error: insertPagamentoError } = await supabaseAdmin
          .schema("billing")
          .from("pagamentos")
          .insert(pagamentoPayload);

        if (insertPagamentoError) {
          console.error("Erro ao inserir pagamento:", insertPagamentoError);
          return;
        }
      }
    }

    if (payment.status !== "approved") {
      console.log("Pagamento ainda não aprovado:", payment.status);
      return;
    }

    const agora = new Date();
    const dataFim = new Date();
    dataFim.setDate(dataFim.getDate() + 30);

    const { error: ativarAssinaturaError } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .update({
        status: "active",
        data_inicio: agora.toISOString(),
        data_fim: dataFim.toISOString(),
        updated_at: agora.toISOString(),
      })
      .eq("id", assinatura.id);

    if (ativarAssinaturaError) {
      console.error("Erro ao ativar assinatura:", ativarAssinaturaError);
      return;
    }

    console.log("Assinatura ativada com sucesso:", {
      assinaturaId: assinatura.id,
      userId: assinatura.user_id,
      planoId: assinatura.plano_id,
      paymentId: payment.id,
    });
  }

    async buscarMinhaAssinatura(userId: string) {
    const agora = new Date().toISOString();

    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select(`
        id,
        user_id,
        plano_id,
        status,
        data_inicio,
        data_fim,
        created_at,
        updated_at
      `)
      .eq("user_id", userId)
      .eq("status", "active")
      .or(`data_fim.is.null,data_fim.gte.${agora}`)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new BadRequestException({
        message: "Erro ao consultar assinatura ativa.",
        supabase: error,
      });
    }

    return {
      ativa: Boolean(data),
      assinatura: data ?? null,
    };
  }

  private async buscarPlano(planoId: string): Promise<Plano> {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("planos")
      .select("id, nome, preco_mensal")
      .eq("id", planoId)
      .eq("ativo", true)
      .single();

    if (error || !data) {
      throw new BadRequestException("Plano não encontrado ou inativo.");
    }

    return data as Plano;
  }
}