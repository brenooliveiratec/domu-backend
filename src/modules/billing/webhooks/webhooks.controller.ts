import { Body, Controller, Post, Query } from "@nestjs/common";

import { WebhooksService } from "./webhooks.service";

@Controller("billing/webhooks")
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) { }

 @Post("mercado-pago")
mercadoPagoWebhook(@Body() body: any, @Query() query: any) {
  return this.webhooksService.processMercadoPagoWebhook({
    ...body,
    ...query,
  });
}
}