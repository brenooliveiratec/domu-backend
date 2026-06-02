import { Module } from "@nestjs/common";

import { AssinaturasModule } from "../assinaturas/assinaturas.module";
import { MercadoPagoController } from "./mercado-pago.controller";
import { MercadoPagoService } from "./mercado-pago.service";

@Module({
  imports: [AssinaturasModule],
  controllers: [MercadoPagoController],
  providers: [MercadoPagoService],
  exports: [MercadoPagoService],
})
export class MercadoPagoModule { }