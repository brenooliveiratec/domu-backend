import { IsArray, IsOptional, IsString } from "class-validator";

export class GerarPdfFinanceiroDto {
  @IsOptional()
  @IsString()
  periodo?: string;

  @IsOptional()
  @IsString()
  dataGeracao?: string;

  @IsOptional()
  @IsArray()
  vendas?: unknown[];

  @IsOptional()
  @IsArray()
  comissoes?: unknown[];
}