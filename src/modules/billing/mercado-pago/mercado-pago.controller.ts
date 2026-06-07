import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { RequestUser } from "../../../common/types/request-user.type";

import { MercadoPagoService } from "./mercado-pago.service";

@Controller("billing/mercado-pago")
export class MercadoPagoController {
  constructor(private readonly mercadoPagoService: MercadoPagoService) { }

  @Post("assinatura")
  @UseGuards(SupabaseAuthGuard)
  criarAssinatura(
    @CurrentUser() user: RequestUser,
    @Body() body: { plano_id: string },
  ) {
    return this.mercadoPagoService.criarAssinatura({
      userId: user.id,
      email: user.email,
      planoId: body.plano_id,
    });
  }

  @Post("pix")
  @UseGuards(SupabaseAuthGuard)
  criarPagamentoPix(
    @CurrentUser() user: RequestUser,
    @Body() body: { plano_id: string },
  ) {
    return this.mercadoPagoService.criarPagamentoPix({
      userId: user.id,
      email: user.email,
      planoId: body.plano_id,
    });
  }

  @Get("assinatura/:preapprovalId")
  @UseGuards(SupabaseAuthGuard)
  consultarAssinatura(@Param("preapprovalId") preapprovalId: string) {
    return this.mercadoPagoService.consultarAssinatura(preapprovalId);
  }
}
