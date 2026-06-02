import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { LeadsService } from "./leads.service";

@Controller("leads")
@UseGuards(SupabaseAuthGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) { }

  @Get()
  async findAll(@CurrentUser() user: RequestUser) {
    return this.leadsService.findAllByUser(user.id);
  }

  @Post()
  async create(@CurrentUser() user: RequestUser, @Body() body: any) {
    return this.leadsService.create(user.id, body);
  }

  @Patch(":id")
  async update(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @Body() body: any,
  ) {
    return this.leadsService.update(user.id, id, body);
  }

  @Delete(":id")
  async remove(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.leadsService.remove(user.id, id);
  }
}