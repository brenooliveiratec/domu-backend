import { Allow, IsArray, IsOptional } from "class-validator";

export class GerarPdfPropostaDto {
  @Allow()
  nome?: unknown;

  @Allow()
  proposta?: unknown;

  @Allow()
  telefone?: unknown;

  @Allow()
  cpf?: unknown;

  @Allow()
  email?: unknown;

  @Allow()
  endereco?: unknown;

  @Allow()
  estadoCivil?: unknown;

  @Allow()
  corretora?: unknown;

  @Allow()
  torre?: unknown;

  @Allow()
  unidade?: unknown;

  @Allow()
  empreendimento?: unknown;

  @Allow()
  tipoPlanta?: unknown;

  @Allow()
  metragem?: unknown;

  @Allow()
  valorImovel?: unknown;

  @Allow()
  valorEntrada?: unknown;

  @Allow()
  pctEntrada?: unknown;

  @Allow()
  quantParcelas?: unknown;

  @Allow()
  dataEntrega?: unknown;

  @Allow()
  mesesAteEntrega?: unknown;

  @Allow()
  parcelasAteEntrega?: unknown;

  @Allow()
  valorPagoAteEntrega?: unknown;

  @Allow()
  valorRestantePosEntrega?: unknown;

  @Allow()
  percentualPagoAteEntrega?: unknown;

  @Allow()
  percentualRestantePosEntrega?: unknown;

  @Allow()
  regimeCorrecao?: unknown;

  @Allow()
  obs?: unknown;

  @IsOptional()
  @IsArray()
  baloes?: unknown[];

  @Allow()
  totalBaloes?: unknown;

  @Allow()
  saldoDevedor?: unknown;

  @Allow()
  valorParcela?: unknown;

  @Allow()
  dataRegistro?: unknown;

  @Allow()
  saldoDevedorFormatado?: unknown;

  @Allow()
  valorParcelaFormatado?: unknown;

  @Allow()
  totalBaloesFormatado?: unknown;
}