import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { RequestUser } from "../../../common/types/request-user.type";

import { MercadoPagoService } from "./mercado-pago.service";

import { CriarPagamentoDto } from "./dto/criar-pagamento.dto";

import { Throttle } from "@nestjs/throttler";

@Controller("billing/mercado-pago")
export class MercadoPagoController {
  constructor(private readonly mercadoPagoService: MercadoPagoService) { }

  @Post("assinatura")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseGuards(SupabaseAuthGuard)
  criarAssinatura(
    @CurrentUser() user: RequestUser,
    @Body() body: CriarPagamentoDto,
  ) {
    return this.mercadoPagoService.criarAssinatura({
      userId: user.id,
      email: user.email,
      planoId: body.plano_id,
    });
  }

  @Post("pix")
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @UseGuards(SupabaseAuthGuard)
  criarPagamentoPix(
    @CurrentUser() user: RequestUser,
    @Body() body: CriarPagamentoDto,
  ) {
    return this.mercadoPagoService.criarPagamentoPix({
      userId: user.id,
      email: user.email,
      planoId: body.plano_id,
    });
  }

    @Get("minha-assinatura")
  @UseGuards(SupabaseAuthGuard)
  minhaAssinatura(@CurrentUser() user: RequestUser) {
    return this.mercadoPagoService.buscarMinhaAssinatura(user.id);
  }

    @Post("webhook")
  @HttpCode(200)
  async receberWebhookMercadoPago(
    @Body() body: any,
    @Query() query: any,
  ) {
    await this.mercadoPagoService.processarWebhookMercadoPago(body, query);

    return {
      received: true,
    };
  }

  @Get("assinatura/:preapprovalId")
  @UseGuards(SupabaseAuthGuard)
  consultarAssinatura(@Param("preapprovalId") preapprovalId: string) {
    return this.mercadoPagoService.consultarAssinatura(preapprovalId);
  }
}
