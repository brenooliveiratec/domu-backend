import { Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../../config/supabase.config";

type CreateAssinaturaData = {
  userId: string;
  planoId: string;
  mercadoPagoPreapprovalId?: string;
};

@Injectable()
export class AssinaturasService {
  async findCurrentByUser(userId: string) {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .select(`
        *,
        plano:planos(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw error;
    }

    return data;
  }

  async createPending(payload: CreateAssinaturaData) {
    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .insert({
        user_id: payload.userId,
        plano_id: payload.planoId,
        mercado_pago_preapproval_id: payload.mercadoPagoPreapprovalId,
        status: "pending",
        data_inicio: null,
        data_fim: null,
      })
      .select(`
        *,
        plano:planos(*)
      `)
      .single();

    if (error) {
      throw error;
    }

    return data;
  }

  async updateStatusById(
    assinaturaId: string,
    status: string,
    mercadoPagoPreapprovalId?: string,
  ) {
    const payload: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (status === "active") {
      payload.data_inicio = new Date().toISOString().split("T")[0];
    }

    if (["cancelled", "expired", "rejected"].includes(status)) {
      payload.data_fim = new Date().toISOString().split("T")[0];
    }

    if (mercadoPagoPreapprovalId) {
      payload.mercado_pago_preapproval_id = mercadoPagoPreapprovalId;
    }

    const { data, error } = await supabaseAdmin
      .schema("billing")
      .from("assinaturas")
      .update(payload)
      .eq("id", assinaturaId)
      .select(`
        *,
        plano:planos(*)
      `)
      .single();

    if (error || !data) {
      throw new NotFoundException("Assinatura não encontrada.");
    }

    return data;
  }

  async hasActivePlan(userId: string) {
    const assinatura = await this.findCurrentByUser(userId);

    return {
      active: assinatura?.status === "active",
      assinatura,
    };
  }
}