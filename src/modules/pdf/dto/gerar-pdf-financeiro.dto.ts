import { Allow } from "class-validator";

export class GerarPdfFinanceiroDto {
  @Allow()
  periodo?: unknown;

  @Allow()
  dataGeracao?: unknown;

  @Allow()
  totalContratos?: unknown;

  @Allow()
  vgv?: unknown;

  @Allow()
  comissaoTotalGeral?: unknown;

  @Allow()
  recebido?: unknown;

  @Allow()
  aReceber?: unknown;
}