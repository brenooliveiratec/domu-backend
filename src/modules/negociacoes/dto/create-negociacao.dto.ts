import {
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";

import { Type } from "class-transformer";

class BalaoDto {
  @IsDateString()
  data_balao: string;

  @IsNumber()
  valor: number;
}

export class CreateNegociacaoDto {
  @IsUUID()
  lead_id: string;

  @IsOptional()
  @IsUUID()
  empreendimento_id?: string;

  @IsOptional()
  @IsUUID()
  status_id?: string;

  @IsOptional()
  @IsString()
  numero_proposta?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  torre?: string;

  @IsOptional()
  @IsString()
  unidade?: string;

  @IsOptional()
  @IsString()
  tipo_planta?: string;

  @IsOptional()
  @IsString()
  metragem?: string;

  @IsNumber()
  valor_imovel: number;

  @IsNumber()
  entrada: number;

  @IsOptional()
  @IsNumber()
  saldo_devedor?: number;

  @IsOptional()
  @IsNumber()
  quantidade_parcelas?: number;

  @IsOptional()
  @IsNumber()
  valor_parcela?: number;

  @IsOptional()
  @IsString()
  regime_correcao?: string;

  @IsOptional()
  @IsNumber()
  percentual_comissao?: number;

  @IsOptional()
  @IsNumber()
  valor_comissao?: number;

  @IsOptional()
  @IsNumber()
  bonus?: number;

  @IsOptional()
  @IsDateString()
  data_fechamento?: string;

  @IsOptional()
  @IsString()
  observacoes?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BalaoDto)
  baloes?: BalaoDto[];
}