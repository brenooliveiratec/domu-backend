import { IsOptional, IsString } from "class-validator";

export class GerarPdfPainelDto {
  @IsOptional()
  @IsString()
  dataGeracao?: string;

  @IsOptional()
  @IsString()
  vendasDoMes?: string;

  @IsOptional()
  @IsString()
  totalPropostas?: string;

  @IsOptional()
  @IsString()
  contatosAtivos?: string;

  @IsOptional()
  @IsString()
  taxaConversao?: string;

  @IsOptional()
  @IsString()
  comissaoAReceber?: string;
}