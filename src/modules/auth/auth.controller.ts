import { Controller, Get, UseGuards } from "@nestjs/common";

import { AuthService } from "./auth.service";
import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Get("me")
  @UseGuards(SupabaseAuthGuard)
  async me(@CurrentUser() user: RequestUser) {
    const authUser = await this.authService.getUserById(user.id);

    return {
      user: authUser,
    };
  }
}