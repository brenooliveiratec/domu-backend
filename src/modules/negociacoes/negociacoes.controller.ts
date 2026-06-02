import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { NegociacoesService } from "./negociacoes.service";
import { CreateNegociacaoDto } from "./dto/create-negociacao.dto";
import { UpdateNegociacaoDto } from "./dto/update-negociacao.dto";

@Controller("negociacoes")
@UseGuards(SupabaseAuthGuard)
export class NegociacoesController {
  constructor(private readonly negociacoesService: NegociacoesService) { }

  @Get()
  findAll(@CurrentUser() user: RequestUser) {
    return this.negociacoesService.findAll(user.id);
  }

  @Get(":id")
  findOne(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.negociacoesService.findOne(user.id, id);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body() body: CreateNegociacaoDto) {
    return this.negociacoesService.create(user.id, body);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: RequestUser,
    @Param("id") id: string,
    @Body() body: UpdateNegociacaoDto,
  ) {
    return this.negociacoesService.update(user.id, id, body);
  }

  @Delete(":id")
  remove(@CurrentUser() user: RequestUser, @Param("id") id: string) {
    return this.negociacoesService.remove(user.id, id);
  }
}