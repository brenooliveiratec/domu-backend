import { Controller, Get, Param } from "@nestjs/common";

import { PlanosService } from "./planos.service";

@Controller("billing/planos")
export class PlanosController {
  constructor(private readonly planosService: PlanosService) { }

  @Get()
  findAll() {
    return this.planosService.findAll();
  }

  @Get(":id")
  findById(@Param("id") id: string) {
    return this.planosService.findById(id);
  }
}