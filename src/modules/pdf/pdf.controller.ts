import { Body, Controller, Header, Post, UseGuards } from "@nestjs/common";
import { SupabaseAuthGuard } from "../../common/guards/supabase-auth.guard";
import { PdfService } from "./pdf.service";

@Controller("pdf")
@UseGuards(SupabaseAuthGuard)
export class PdfController {
  constructor(private readonly pdfService: PdfService) {}

  @Post("proposta")
  @Header("Content-Type", "application/pdf")
  @Header("Content-Disposition", 'attachment; filename="proposta-domu.pdf"')
  async gerarProposta(@Body() dados: any) {
    return this.pdfService.gerarPdfProposta(dados);
  }
}