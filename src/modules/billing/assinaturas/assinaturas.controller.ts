import { Controller, Get, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../../common/decorators/current-user.decorator";
import { RequestUser } from "../../../common/types/request-user.type";

import { AssinaturasService } from "./assinaturas.service";

@Controller("billing/assinaturas")
@UseGuards(SupabaseAuthGuard)
export class AssinaturasController {
  constructor(private readonly assinaturasService: AssinaturasService) { }

  @Get("minha")
  findMinhaAssinatura(@CurrentUser() user: RequestUser) {
    return this.assinaturasService.findCurrentByUser(user.id);
  }

  @Get("status")
  status(@CurrentUser() user: RequestUser) {
    return this.assinaturasService.hasActivePlan(user.id);
  }
}