import { IsOptional, IsString, IsUUID } from "class-validator";

export class CreateLeadDto {
  @IsString()
  nome: string;

  @IsString()
  telefone: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  cpf?: string;

  @IsOptional()
  @IsUUID()
  origem_id?: string;

  @IsOptional()
  @IsUUID()
  status_id?: string;

  @IsOptional()
  @IsUUID()
  empreendimento_id?: string;

  @IsOptional()
  @IsString()
  empreendimento_nome?: string;

  @IsOptional()
  @IsString()
  observacoes?: string;
}