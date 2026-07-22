import { IsArray, IsObject, IsOptional, IsString } from "class-validator";

export class GerarPdfPropostaDto {
  @IsOptional()
  @IsString()
  cliente?: string;

  @IsOptional()
  @IsString()
  cpf?: string;

  @IsOptional()
  @IsString()
  telefone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  endereco?: string;

  @IsOptional()
  @IsString()
  corretor?: string;

  @IsOptional()
  @IsString()
  numeroProposta?: string;

  @IsOptional()
  @IsArray()
  baloes?: unknown[];
}