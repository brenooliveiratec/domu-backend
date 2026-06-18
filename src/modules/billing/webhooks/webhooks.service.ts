import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../../config/supabase.config";
import { AssinaturasService } from "../assinaturas/assinaturas.service";
import { PagamentosService } from "../pagamentos/pagamentos.service";
import { MercadoPagoService } from "../mercado-pago/mercado-pago.service";

@Injectable()
export class WebhooksService {
  constructor(
    private readonly assinaturasService: AssinaturasService,
    private readonly pagamentosService: PagamentosService,
    private readonly mercadoPagoService: MercadoPagoService,
  ) { }

  async processMercadoPagoWebhook(payload: any) {
    const webhook = await this.saveWebhookPayload(payload);

    const type = payload.type || payload.topic;
const resourceId =
  payload.data?.id ||
  payload.id ||
  payload["data.id"];

    if (!type || !resourceId) {
      await this.markWebhookAsProcessed(webhook.id, false);
      return {
        received: true,
        message: "Webhook recebido, mas sem tipo ou ID de recurso.",
      };
    }

    if (type === "subscription_preapproval" || type === "preapproval") {
      await this.processSubscription(resourceId);
    }

    if (type === "payment") {
      await this.processPayment(resourceId);
    }

    await this.markWebhookAsProcessed(webhook.id, true);

    return {
      received: true,
      type,
      resourceId,
    };
  }

  private async saveWebhookPayload(payload: any) {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("webhooks_mercado_pago")
      .insert({
        evento: payload.type || payload.topic || "unknown",
        mercado_pago_id: payload.data?.id || payload.id || payload["data.id"] || null,
        payload,
        processado: false,
      })
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  private async markWebhookAsProcessed(webhookId: string, processado: boolean) {
    const { error } = await supabaseAdmin
      .schema("billing")
      .from("webhooks_mercado_pago")
      .update({
        processado,
      })
      .eq("id", webhookId);

    if (error) {
      throw error;
    }
  }

  private async processSubscription(preapprovalId: string) {
    const assinaturaMercadoPago =
      await this.mercadoPagoService.consultarAssinatura(preapprovalId);

    const externalReference = assinaturaMercadoPago.external_reference;

    if (!externalReference) {
      return;
    }

    const statusMap: Record<string, string> = {
      authorized: "active",
      pending: "pending",
      paused: "paused",
      cancelled: "cancelled",
      rejected: "rejected",
    };

    const status =
      statusMap[assinaturaMercadoPago.status] || assinaturaMercadoPago.status;

    await this.assinaturasService.updateStatusById(
      externalReference,
      status,
      preapprovalId,
    );
  }

  private async processPayment(paymentId: string) {
  const payment = await this.consultarPagamento(paymentId);

  const preapprovalId = payment.preapproval_id;
  const externalReference = payment.external_reference;
  const status = payment.status;
  const valor = payment.transaction_amount || 0;

  let assinatura: any = null;

  if (preapprovalId) {
    const { data } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select("*")
      .eq("mercado_pago_preapproval_id", preapprovalId)
      .maybeSingle();

    assinatura = data;
  }

  if (!assinatura && externalReference) {
    const { data } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select("*")
      .eq("id", externalReference)
      .maybeSingle();

    assinatura = data;
  }

  if (!assinatura) {
    const { data } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select("*")
      .eq("mercado_pago_preapproval_id", String(payment.id))
      .maybeSingle();

    assinatura = data;
  }

  if (!assinatura) {
    return;
  }

  await this.pagamentosService.create({
    userId: assinatura.user_id,
    assinaturaId: assinatura.id,
    mercadoPagoPaymentId: String(payment.id),
    status,
    valor,
    dataPagamento: payment.date_approved || null,
    payload: payment,
  });

  if (status === "approved") {
    const quantidadeMeses =
      Number(payment.metadata?.quantidade_meses || 1) || 1;

    const dataInicio = new Date();
    const dataFim = new Date(dataInicio);

    dataFim.setMonth(dataFim.getMonth() + quantidadeMeses);

    await this.assinaturasService.updateStatusById(
      assinatura.id,
      "active",
      preapprovalId || String(payment.id),
    );

    await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .update({
        data_inicio: dataInicio.toISOString().split("T")[0],
        data_fim: dataFim.toISOString().split("T")[0],
        updated_at: new Date().toISOString(),
      })
      .eq("id", assinatura.id);
  }
}

  private async consultarPagamento(paymentId: string) {
    const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;

    if (!accessToken) {
      throw new Error("MERCADO_PAGO_ACCESS_TOKEN não configurado.");
    }

    const response = await fetch(
      `https://api.mercadopago.com/v1/payments/${paymentId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error("Erro ao consultar pagamento no Mercado Pago.");
    }

    return data;
  }
}