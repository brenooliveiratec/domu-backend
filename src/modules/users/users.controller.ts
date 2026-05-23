import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";

import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { RequestUser } from "../../common/types/request-user.type";

import { UsersService } from "./users.service";

type UpdateProfileBody = {
  nome?: string;
  telefone?: string;
};

@Controller("users")
@UseGuards(SupabaseAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  async getMe(@CurrentUser() user: RequestUser) {
    return this.usersService.createProfileIfNotExists(user.id, user.email);
  }

  @Patch("me")
  async updateMe(
    @CurrentUser() user: RequestUser,
    @Body() body: UpdateProfileBody,
  ) {
    return this.usersService.updateProfile(user.id, body);
  }
}