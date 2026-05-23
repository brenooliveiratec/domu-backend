import { Injectable, NotFoundException } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";
import { CreateNegociacaoDto } from "./dto/create-negociacao.dto";
import { UpdateNegociacaoDto } from "./dto/update-negociacao.dto";

@Injectable()
export class NegociacoesService {
  async findAll(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("negociacoes")
      .select(`
        *,
        lead:leads(*),
        empreendimento:empreendimentos(*),
        baloes:negociacoes_baloes(*)
      `)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      throw error;
    }

    return data;
  }

  async findOne(userId: string, negociacaoId: string) {
    const { data, error } = await supabaseAdmin
      .from("negociacoes")
      .select(`
        *,
        lead:leads(*),
        empreendimento:empreendimentos(*),
        baloes:negociacoes_baloes(*)
      `)
      .eq("id", negociacaoId)
      .eq("user_id", userId)
      .single();

    if (error || !data) {
      throw new NotFoundException("Negociação não encontrada.");
    }

    return data;
  }

  async create(userId: string, dto: CreateNegociacaoDto) {
    const { baloes, ...negociacaoPayload } = dto;

    const { data: negociacao, error } = await supabaseAdmin
      .from("negociacoes")
      .insert({
        user_id: userId,
        lead_id: negociacaoPayload.lead_id,
        empreendimento_id: negociacaoPayload.empreendimento_id,
        status_id: negociacaoPayload.status_id,
        numero_proposta: negociacaoPayload.numero_proposta,
        status: negociacaoPayload.status || "simulacao",
        torre: negociacaoPayload.torre,
        unidade: negociacaoPayload.unidade,
        tipo_planta: negociacaoPayload.tipo_planta,
        metragem: negociacaoPayload.metragem,
        valor_imovel: negociacaoPayload.valor_imovel,
        entrada: negociacaoPayload.entrada,
        saldo_devedor: negociacaoPayload.saldo_devedor,
        quantidade_parcelas: negociacaoPayload.quantidade_parcelas,
        valor_parcela: negociacaoPayload.valor_parcela,
        regime_correcao: negociacaoPayload.regime_correcao,
        percentual_comissao: negociacaoPayload.percentual_comissao,
        valor_comissao: negociacaoPayload.valor_comissao,
        bonus: negociacaoPayload.bonus || 0,
        data_fechamento: negociacaoPayload.data_fechamento,
        observacoes: negociacaoPayload.observacoes,
      })
      .select("*")
      .single();

    if (error) {
      throw error;
    }

    if (baloes && baloes.length > 0) {
      const baloesPayload = baloes.map((balao) => ({
        user_id: userId,
        negociacao_id: negociacao.id,
        data_balao: balao.data_balao,
        valor: balao.valor,
      }));

      const { error: baloesError } = await supabaseAdmin
        .from("negociacoes_baloes")
        .insert(baloesPayload);

      if (baloesError) {
        throw baloesError;
      }
    }

    return this.findOne(userId, negociacao.id);
  }

  async update(userId: string, negociacaoId: string, dto: UpdateNegociacaoDto) {
    const { baloes, ...negociacaoPayload } = dto;

    const { data, error } = await supabaseAdmin
      .from("negociacoes")
      .update({
        ...negociacaoPayload,
      })
      .eq("id", negociacaoId)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error || !data) {
      throw new NotFoundException("Negociação não encontrada para atualizar.");
    }

    if (baloes) {
      const { error: deleteError } = await supabaseAdmin
        .from("negociacoes_baloes")
        .delete()
        .eq("negociacao_id", negociacaoId)
        .eq("user_id", userId);

      if (deleteError) {
        throw deleteError;
      }

      if (baloes.length > 0) {
        const baloesPayload = baloes.map((balao) => ({
          user_id: userId,
          negociacao_id: negociacaoId,
          data_balao: balao.data_balao,
          valor: balao.valor,
        }));

        const { error: insertError } = await supabaseAdmin
          .from("negociacoes_baloes")
          .insert(baloesPayload);

        if (insertError) {
          throw insertError;
        }
      }
    }

    return this.findOne(userId, negociacaoId);
  }

  async remove(userId: string, negociacaoId: string) {
    const { error } = await supabaseAdmin
      .from("negociacoes")
      .delete()
      .eq("id", negociacaoId)
      .eq("user_id", userId);

    if (error) {
      throw error;
    }

    return {
      message: "Negociação removida com sucesso.",
    };
  }
}