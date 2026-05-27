import { Injectable } from "@nestjs/common";

import { supabaseAdmin } from "../../config/supabase.config";

@Injectable()
export class LeadsService {
  async findAllByUser(userId: string) {
    const { data, error } = await supabaseAdmin
      .from("leads")
      .select(`
        id,
        nome,
        telefone,
        email,
        cpf,
        observacoes,
        data_cadastro,
        ultima_interacao,
        origens:origem_id(nome),
        status_funil:status_id(nome),
        empreendimentos:empreendimento_id(nome)
      `)
      .eq("user_id", userId)
      .order("ultima_interacao", { ascending: false });

    if (error) {
      throw error;
    }

    return (data || []).map((lead: any) => ({
      id: lead.id,
      data: lead.data_cadastro,
      contato: lead.telefone || "",
      cliente: lead.nome || "",
      origem: lead.origens?.nome || "Não definido",
      produto: lead.empreendimentos?.nome || "",
      status: lead.status_funil?.nome || "Pré atendimento",
      obs: lead.observacoes || "",
      ultimaInteracao: lead.ultima_interacao || lead.data_cadastro,

      email: lead.email || "",
      cpf: lead.cpf || "",

      dataVisita: "",
      resultadoVisita: "Não definido",
      novaDataVisita: "",
      numPre: "",
      vendaTorre: "",
      vendaUnidade: "",
      vendaValor: "",
      vendaBonus: "",
      vendaPerc: "",
      nf1: "",
      nfData1: "",
      pagData1: "",
      nf2: "",
      nfData2: "",
      pagData2: "",
    }));
  }
}