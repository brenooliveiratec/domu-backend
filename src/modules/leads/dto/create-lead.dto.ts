import { IsIn, IsObject, IsOptional, IsString, MaxLength } from "class-validator";

const STATUS_LEAD = [
  "Pré atendimento",
  "Atendimento",
  "Visita",
  "Documentação",
  "Pré cadastro",
  "Proposta",
  "Venda",
];

export class CreateLeadDto {
  @IsOptional() @IsString() email?: string;
  @IsOptional() @IsString() cpf?: string;
  @IsOptional() @IsString() @MaxLength(150) cliente?: string;
  @IsOptional() @IsString() @MaxLength(30) contato?: string;
  @IsOptional() @IsString() origem?: string;
  @IsOptional() @IsString() produto?: string;
  @IsOptional() @IsIn(STATUS_LEAD) status?: string;
  @IsOptional() @IsString() obs?: string;

  @IsOptional() @IsString() data?: string;
  @IsOptional() @IsString() ultimaInteracao?: string;

  @IsOptional() @IsString() dataVisita?: string;
  @IsOptional() @IsString() resultadoVisita?: string;
  @IsOptional() @IsString() novaDataVisita?: string;

  @IsOptional() @IsString() numPre?: string;
  @IsOptional() @IsString() vendaTorre?: string;
  @IsOptional() @IsString() vendaUnidade?: string;
  @IsOptional() @IsString() vendaValor?: string;
  @IsOptional() @IsString() vendaBonus?: string;
  @IsOptional() @IsString() vendaPerc?: string;

  @IsOptional() @IsString() nf1?: string;
  @IsOptional() @IsString() nfData1?: string;
  @IsOptional() @IsString() pagData1?: string;
  @IsOptional() @IsString() nf2?: string;
  @IsOptional() @IsString() nfData2?: string;
  @IsOptional() @IsString() pagData2?: string;

  @IsOptional() @IsObject() propostaDados?: Record<string, unknown>;
  @IsOptional() @IsObject() proposta_dados?: Record<string, unknown>;
}