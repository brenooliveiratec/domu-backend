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

  const notificationUrl =
    "https://domu-backend-production.up.railway.app/billing/webhooks/mercado-pago";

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
        success: `${frontendUrl}/planos`,
        failure: `${frontendUrl}/planos`,
        pending: `${frontendUrl}/planos`,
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

  await this.assinaturasService.updateStatusById(
    assinaturaPendente.id,
    "pending",
    data.id,
  );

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