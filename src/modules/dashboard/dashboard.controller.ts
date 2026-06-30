import { Controller, Get, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { DashboardService } from "./dashboard.service";

@Controller("dashboard")
@UseGuards(SupabaseAuthGuard)
export class DashboardController {
    constructor(private readonly dashboardService: DashboardService) { }

    @Get("resumo")
    resumo(@CurrentUser() user: RequestUser) {
        return this.dashboardService.resumo(user.id);
    }
}