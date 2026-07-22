import { IsUUID } from "class-validator";

export class CriarPagamentoDto {
  @IsUUID()
  plano_id: string;
}