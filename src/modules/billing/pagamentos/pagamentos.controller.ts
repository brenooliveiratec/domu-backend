import { Controller, Get, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { RequestUser } from "../../../common/types/request-user.type";

import { PagamentosService } from "./pagamentos.service";

@Controller("billing/pagamentos")
@UseGuards(SupabaseAuthGuard)
export class PagamentosController {
  constructor(private readonly pagamentosService: PagamentosService) { }

  @Get("meus")
  findMeusPagamentos(@CurrentUser() user: RequestUser) {
    return this.pagamentosService.findAllByUser(user.id);
  }
}