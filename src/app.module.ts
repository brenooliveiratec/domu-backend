import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { DashboardModule } from "./modules/dashboard/dashboard.module";

import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";

import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { LeadsModule } from "./modules/leads/leads.module";
import { NegociacoesModule } from "./modules/negociacoes/negociacoes.module";
import { FinanceiroModule } from "./modules/financeiro/financeiro.module";
import { BillingModule } from "./modules/billing/billing.module";
import { PdfModule } from "./modules/pdf/pdf.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    AuthModule,
    UsersModule,
    LeadsModule,
    NegociacoesModule,
    FinanceiroModule,
    BillingModule,
    DashboardModule,
    PdfModule,
  ],

  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }