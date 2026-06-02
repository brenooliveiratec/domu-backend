import { Body, Controller, Get, Param, Patch, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { FinanceiroService } from "./financeiro.service";

@Controller("financeiro")
@UseGuards(SupabaseAuthGuard)
export class FinanceiroController {
  constructor(private readonly financeiroService: FinanceiroService) { }

  @Get("resumo")
  resumo(@CurrentUser() user: RequestUser) {
    return this.financeiroService.resumo(user.id);
  }

  @Get("vendas")
  listarVendas(@CurrentUser() user: RequestUser) {
    return this.financeiroService.listarVendas(user.id);
  }

  @Get("comissoes")
  listarComissoes(@CurrentUser() user: RequestUser) {
    return this.financeiroService.listarComissoes(user.id);
  }

  @Patch("comissoes/:id/baixa")
  darBaixaComissao(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @Body()
    body: {
      nota_fiscal?: string;
      data_nf?: string;
      data_pagamento?: string;
    },
  ) {
    return this.financeiroService.darBaixaComissao(user.id, id, body);
  }
}