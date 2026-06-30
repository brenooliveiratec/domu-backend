import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { CreateLeadDto } from "./dto/create-lead.dto";
import { UpdateLeadDto } from "./dto/update-lead.dto";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { LeadsService } from "./leads.service";

@Controller("leads")
@UseGuards(SupabaseAuthGuard)
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) { }

  @Get()
  async findAll(
    @CurrentUser() user: RequestUser,
    @Query("status") status?: string,
    @Query("excludeStatus") excludeStatus?: string,
  ) {
    return this.leadsService.findAllByUser(user.id, { status, excludeStatus });
  }

  @Get(":id")
  async findOne(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.leadsService.findOneByUser(user.id, id);
  }

  @Post()
  async create(@CurrentUser() user: RequestUser, @Body() body: CreateLeadDto) {
    return this.leadsService.create(user.id, body);
  }

  @Patch(":id")
  async update(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @Body() body: UpdateLeadDto,
  ) {
    return this.leadsService.update(user.id, id, body);
  }

  @Delete(":id")
  async remove(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.leadsService.remove(user.id, id);
  }
}