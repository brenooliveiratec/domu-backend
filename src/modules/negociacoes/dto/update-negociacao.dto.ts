import { PartialType } from "@nestjs/mapped-types";

import { CreateNegociacaoDto } from "./create-negociacao.dto";

export class UpdateNegociacaoDto extends PartialType(CreateNegociacaoDto) { }