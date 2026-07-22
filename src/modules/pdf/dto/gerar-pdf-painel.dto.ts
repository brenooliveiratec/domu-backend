import { Allow } from "class-validator";

export class GerarPdfPainelDto {
  @Allow()
  dataGeracao?: unknown;

  @Allow()
  vendasDoMes?: unknown;

  @Allow()
  totalPropostas?: unknown;

  @Allow()
  contatosAtivos?: unknown;

  @Allow()
  taxaConversao?: unknown;

  @Allow()
  comissaoAReceber?: unknown;
}