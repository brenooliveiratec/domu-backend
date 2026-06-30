import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

@Injectable()
export class DashboardService {
    async resumo(userId: string) {
        const hoje = new Date();
        const mesAtual = hoje.getMonth();
        const anoAtual = hoje.getFullYear();

        const { data: leads, error: leadsError } = await supabaseAdmin
            .from("leads")
            .select(`
        id,
        data_cadastro,
        ultima_interacao,
        status_funil:status_id(nome)
      `)
            .eq("user_id", userId);

        if (leadsError) {
            throw leadsError;
        }

        const listaLeads = leads || [];

        const getStatus = (lead: any) => {
            return lead.status_funil?.nome || "Pré atendimento";
        };

        const getDataReferencia = (lead: any) => {
            return lead.ultima_interacao || lead.data_cadastro;
        };

        const vendasDoMes = listaLeads.filter((lead: any) => {
            const status = getStatus(lead);
            const dataReferencia = getDataReferencia(lead);

            if (status !== "Venda" || !dataReferencia) {
                return false;
            }

            const data = new Date(`${dataReferencia}T00:00:00`);

            return data.getMonth() === mesAtual && data.getFullYear() === anoAtual;
        }).length;

        const totalPropostas = listaLeads.filter((lead: any) => {
            return getStatus(lead) === "Proposta";
        }).length;

        const contatosAtivos = listaLeads.filter((lead: any) => {
            const status = getStatus(lead);

            return status !== "Venda" && status !== "Proposta";
        }).length;

        const totalContatosSemPropostas = listaLeads.filter((lead: any) => {
            return getStatus(lead) !== "Proposta";
        }).length;

        const totalVendas = listaLeads.filter((lead: any) => {
            return getStatus(lead) === "Venda";
        }).length;

        const taxaConversao =
            totalContatosSemPropostas > 0
                ? (totalVendas / totalContatosSemPropostas) * 100
                : 0;

        const { data: comissoes, error: comissoesError } = await supabaseAdmin
            .from("comissoes")
            .select("valor")
            .eq("user_id", userId)
            .is("data_pagamento", null);

        if (comissoesError) {
            throw comissoesError;
        }

        const comissaoAReceber = (comissoes || []).reduce((total: number, item: any) => {
            return total + Number(item.valor || 0);
        }, 0);

        return {
            vendasDoMes,
            totalPropostas,
            contatosAtivos,
            taxaConversao,
            comissaoAReceber,
        };
    }
}