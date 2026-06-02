import { Module } from "@nestjs/common";

import { AssinaturasModule } from "../assinaturas/assinaturas.module";
import { PagamentosModule } from "../pagamentos/pagamentos.module";
import { MercadoPagoModule } from "../mercado-pago/mercado-pago.module";

import { WebhooksController } from "./webhooks.controller";
import { WebhooksService } from "./webhooks.service";

@Module({
  imports: [AssinaturasModule, PagamentosModule, MercadoPagoModule],
  controllers: [WebhooksController],
  providers: [WebhooksService],
  exports: [WebhooksService],
})
export class WebhooksModule { }