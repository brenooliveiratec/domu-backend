import { Controller, Get, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { LeadsService } from "./leads.service";

@Controller("leads")
@UseGuards(SupabaseAuthGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  async findAll(@CurrentUser() user: RequestUser) {
    return this.leadsService.findAllByUser(user.id);
  }
}