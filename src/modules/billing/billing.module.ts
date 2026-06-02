import { Module } from "@nestjs/common";

import { PlanosModule } from "./planos/planos.module";
import { AssinaturasModule } from "./assinaturas/assinaturas.module";
import { PagamentosModule } from "./pagamentos/pagamentos.module";
import { MercadoPagoModule } from "./mercado-pago/mercado-pago.module";
import { WebhooksModule } from "./webhooks/webhooks.module";

@Module({
  imports: [
    PlanosModule,
    AssinaturasModule,
    PagamentosModule,
    MercadoPagoModule,
    WebhooksModule,
  ],
  exports: [
    PlanosModule,
    AssinaturasModule,
    PagamentosModule,
    MercadoPagoModule,
    WebhooksModule,
  ],
})
export class BillingModule { }