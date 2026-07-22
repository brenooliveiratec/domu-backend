import { Body, Controller, Header, Post, StreamableFile, UseGuards } from "@nestjs/common";
import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { PdfService } from "./pdf.service";
import { Throttle } from "@nestjs/throttler";

import { GerarPdfPropostaDto } from "./dto/gerar-pdf-proposta.dto";
import { GerarPdfFinanceiroDto } from "./dto/gerar-pdf-financeiro.dto";
import { GerarPdfPainelDto } from "./dto/gerar-pdf-painel.dto";

@Controller("pdf")
@UseGuards(SupabaseAuthGuard)
export class PdfController {
  constructor(private readonly pdfService: PdfService) { }

  @Post("proposta")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Header("Content-Type", "application/pdf")
  @Header("Content-Disposition", 'inline; filename="proposta-domu.pdf"')
  async gerarProposta(@Body() dados: GerarPdfPropostaDto) {
    const pdf = await this.pdfService.gerarPdfProposta(dados);
    return new StreamableFile(pdf);
  }

  @Post("financeiro")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Header("Content-Type", "application/pdf")
  @Header("Content-Disposition", 'inline; filename="relatorio-financeiro-domu.pdf"')
  async gerarFinanceiro(@Body() dados: GerarPdfFinanceiroDto) {
    const pdf = await this.pdfService.gerarPdfFinanceiro(dados);
    return new StreamableFile(pdf);
  }

  @Post("painel")
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Header("Content-Type", "application/pdf")
  @Header("Content-Disposition", 'inline; filename="relatorio-painel-domu.pdf"')
  async gerarPainel(@Body() dados: GerarPdfPainelDto) {
    const pdf = await this.pdfService.gerarPdfPainel(dados);
    return new StreamableFile(pdf);
  }
}