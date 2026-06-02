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

    const response = await fetch("https://api.mercadopago.com/preapproval", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reason: `DOMU - ${plano.nome}`,
        external_reference: assinaturaPendente.id,
        payer_email: payload.email,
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