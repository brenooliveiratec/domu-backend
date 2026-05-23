import { createParamDecorator, ExecutionContext } from "@nestjs/common";

import { Request } from "express";

import { RequestUser } from "../types/request-user.type";

type AuthenticatedRequest = Request & {
  user?: RequestUser;
};

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestUser | undefined => {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequest>();

    return request.user;
  },
);