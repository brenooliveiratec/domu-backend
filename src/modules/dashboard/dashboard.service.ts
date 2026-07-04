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


        const inicioMes = new Date(anoAtual, mesAtual, 1).toISOString().split("T")[0];
        const fimMes = new Date(anoAtual, mesAtual + 1, 0).toISOString().split("T")[0];

        const { count: vendasDoMes, error: vendasDoMesError } = await supabaseAdmin
            .from("negociacoes")
            .select("id", {
                count: "exact",
                head: true,
            })
            .eq("user_id", userId)
            .eq("status", "venda")
            .gte("data_fechamento", inicioMes)
            .lte("data_fechamento", fimMes);

        if (vendasDoMesError) {
            throw vendasDoMesError;
        }

        const totalPropostas = listaLeads.filter((lead: any) => {
            return getStatus(lead) === "Proposta";
        }).length;

        const contatosAtivos = listaLeads.filter((lead: any) => {
            const status = getStatus(lead);

            return status !== "Proposta";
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
            vendasDoMes: vendasDoMes || 0,
            totalPropostas,
            contatosAtivos,
            taxaConversao,
            comissaoAReceber,
        };
    }
}