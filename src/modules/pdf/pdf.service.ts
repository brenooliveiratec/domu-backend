import { Injectable } from "@nestjs/common";
import { chromium } from "playwright";

@Injectable()
export class PdfService {
  async gerarPdfProposta(dados: any) {
    const browser = await chromium.launch({
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    try {
      const page = await browser.newPage();

      await page.setContent(this.htmlProposta(dados), {
        waitUntil: "networkidle",
      });

      const pdf = await page.pdf({
        format: "A4",
        printBackground: true,
        margin: {
          top: "10mm",
          right: "10mm",
          bottom: "10mm",
          left: "10mm",
        },
      });

      await browser.close();

      return pdf;
    } finally {
      await browser.close();
    }
  }
  async gerarPdfFinanceiro(dados: any) {
    const browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    await page.setContent(this.htmlFinanceiro(dados), {
      waitUntil: "networkidle",
    });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "12mm",
        right: "14mm",
        bottom: "12mm",
        left: "14mm",
      },
    });

    await browser.close();

    return pdf;
  }

  async gerarPdfPainel(dados: any) {
    const browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    const page = await browser.newPage();

    await page.setContent(this.htmlPainel(dados), {
      waitUntil: "networkidle",
    });

    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "12mm",
        right: "14mm",
        bottom: "12mm",
        left: "14mm",
      },
    });

    await browser.close();

    return pdf;
  }

  private valor(value: any) {
    const texto = value === null || value === undefined || value === ""
      ? "Não informado"
      : String(value);

    return texto
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  private htmlProposta(dados: any) {
    return `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * {
              box-sizing: border-box;
            }

            body {
              margin: 0;
              background: #ffffff;
              color: #0f3f4a;
              font-family: Arial, sans-serif;
              font-size: 11px;
            }

            .page {
              width: 180mm;
              margin: 0 auto;
              padding: 8mm 0;
            }

            header {
              border-bottom: 1px solid #d8d2c7;
              padding-bottom: 14px;
              margin-bottom: 24px;
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
            }

            .brand {
              font-size: 20px;
              font-weight: 900;
              letter-spacing: 1px;
            }

            .subbrand {
              margin-top: 3px;
              color: #c99a4a;
              font-size: 8px;
              font-weight: 900;
              letter-spacing: 5px;
            }

            .doc-info {
              text-align: right;
              font-size: 11px;
            }

            .doc-info strong {
              display: block;
              font-size: 11px;
              text-transform: uppercase;
            }

            .title {
              text-align: center;
              margin-bottom: 22px;
            }

            .title h1 {
              margin: 0;
              font-size: 24px;
              font-weight: 900;
              text-transform: uppercase;
              letter-spacing: 0;
            }

            .title p {
              margin: 6px 0 0;
              color: #c99a4a;
              font-size: 9px;
              font-weight: 900;
              letter-spacing: 4px;
              text-transform: uppercase;
            }

            section {
              margin-bottom: 20px;
            }

            h2 {
              margin: 0 0 8px;
              padding-bottom: 5px;
              border-bottom: 2px solid #0f3f4a;
              font-size: 13px;
              font-weight: 900;
              text-transform: uppercase;
            }

            .grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              column-gap: 46px;
              row-gap: 8px;
            }

            .item-label {
              font-size: 7px;
              color: #0f3f4a;
              font-weight: 900;
              text-transform: uppercase;
            }

            .item-value {
              margin-top: 1px;
              font-size: 10px;
              font-weight: 800;
            }

            .balloon {
              display: flex;
              justify-content: space-between;
              border-bottom: 1px dashed #d8d2c7;
              padding: 5px 0;
              font-size: 10px;
            }

            .obs {
              font-size: 10px;
              line-height: 1.5;
            }

            footer {
              margin-top: 28px;
              border-top: 1px solid #d8d2c7;
              padding-top: 12px;
              text-align: center;
              font-size: 9px;
              color: #0f3f4a;
            }
          </style>
        </head>

        <body>
          <main class="page">
            <header>
              <div>
                <div class="brand">DOMU</div>
                <div class="subbrand">DADOS IMOBILIÁRIOS</div>
              </div>

              <div class="doc-info">
                <strong>Proposta Comercial</strong>
                <div>Data: ${this.valor(dados.dataRegistro)}</div>
                <div>Nº: ${this.valor(dados.proposta)}</div>
              </div>
            </header>

            <div class="title">
              <h1>Simulador de Vendas</h1>
              <p>Resumo da proposta</p>
            </div>

            <section>
              <h2>Dados do Cliente</h2>
              <div class="grid">
                ${this.item("Cliente", dados.nome)}
                ${this.item("Telefone", dados.telefone)}
                ${this.item("CPF", dados.cpf)}
                ${this.item("E-mail", dados.email)}
                ${this.item("Endereço", dados.endereco)}
                ${this.item("Estado civil", dados.estadoCivil)}
                ${this.item("Corretor responsável", dados.corretora)}
              </div>
            </section>

            <section>
              <h2>Dados do Imóvel</h2>
              <div class="grid">
                ${this.item("Empreendimento", dados.empreendimento)}
                ${this.item("Torre", dados.torre)}
                ${this.item("Unidade", dados.unidade)}
                ${this.item("Tipo de planta", dados.tipoPlanta)}
                ${this.item("Metragem", dados.metragem)}
              </div>
            </section>

            <section>
              <h2>Condições Comerciais</h2>
              <div class="grid">
                ${this.item("Valor do imóvel", dados.valorImovel)}
                ${this.item("Entrada", dados.valorEntrada)}
                ${this.item("Saldo devedor", dados.saldoDevedorFormatado || "R$ 0,00")}
                ${this.item("Quantidade de parcelas", dados.quantParcelas || 60)}
                ${this.item("Valor da parcela", dados.valorParcelaFormatado || "R$ 0,00")}
                ${this.item("Total em balões", dados.totalBaloesFormatado || "R$ 0,00")}
                ${this.item("Regime de correção", dados.regimeCorrecao === "com" ? "Com correção" : dados.regimeCorrecao === "sem" ? "Tabela fixa" : "")}
              </div>
            </section>

            ${(dados.baloes || []).length ? `
              <section>
                <h2>Balões</h2>
                ${(dados.baloes || []).map((balao: any, index: number) => `
                  <div class="balloon">
                    <span>Balão ${index + 1} — ${this.valor(balao.data)}</span>
                    <strong>${this.valor(balao.valor)}</strong>
                  </div>
                `).join("")}
              </section>
            ` : ""}

            ${dados.obs ? `
              <section>
                <h2>Observações</h2>
                <div class="obs">${dados.obs}</div>
              </section>
            ` : ""}

            <footer>
              Simulação sujeita a disponibilidade e alteração sem aviso prévio.
            </footer>
          </main>
        </body>
      </html>
    `;
  }

  private htmlFinanceiro(dados: any) {
    return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; }

          body {
            margin: 0;
            background: #ffffff;
            color: #0f3f4a;
            font-family: Arial, sans-serif;
          }

          .page {
            width: 180mm;
            margin: 0 auto;
            padding: 8mm 0;
          }

          .header {
            border-bottom: 3px solid #0f3f4a;
            padding-bottom: 12px;
            text-align: center;
            margin-bottom: 28px;
          }

          .header h1 {
            margin: 0;
            color: #0f3f4a;
            font-size: 22px;
            font-weight: 900;
            text-transform: uppercase;
          }

          .header p {
            margin: 6px 0 0;
            font-size: 12px;
            font-weight: 900;
            text-transform: uppercase;
          }

          .rows {
            font-size: 15px;
            line-height: 2.4;
          }

          .row {
            display: flex;
            justify-content: space-between;
            border-bottom: 1px solid #e6e0d6;
          }

          .label {
            font-weight: 700;
          }

          .value {
            font-weight: 900;
          }

          .green {
            color: #27ae60;
          }

          .saldo {
            margin-top: 28px;
            border-left: 6px solid #c99a4a;
            background: #f3f1ec;
            padding: 14px 16px;
            color: #0f3f4a;
            font-size: 18px;
            font-weight: 900;
            display: flex;
            justify-content: space-between;
          }

          footer {
            margin-top: 36px;
            border-top: 1px solid #d8d2c7;
            padding-top: 10px;
            text-align: center;
            font-size: 9px;
            color: #0f3f4a;
          }
        </style>
      </head>

      <body>
        <main class="page">
          <div class="header">
            <h1>Fechamento Contábil de Comissões</h1>
            <p>${this.valor(dados.periodo)}</p>
          </div>

          <div class="rows">
            ${this.financeiroRow("Quantidade de Contratos Fechados", dados.totalContratos)}
            ${this.financeiroRow("Valor Geral de Vendas (VGV Total)", dados.vgv)}
            ${this.financeiroRow("Previsão de Comissão Total Gerada", dados.comissaoTotalGeral)}
            ${this.financeiroRow("Comissão Já Recebida (Liquidada)", dados.recebido, "green")}
          </div>

          <div class="saldo">
            <span>SALDO LÍQUIDO A RECEBER:</span>
            <span>${this.valor(dados.aReceber)}</span>
          </div>

          <footer>
            Relatório gerado pelo DOMU.
          </footer>
        </main>
      </body>
    </html>
  `;
  }

  private financeiroRow(label: string, value: any, className = "") {
    return `
    <div class="row">
      <span class="label">${label}</span>
      <span class="value ${className}">${this.valor(value)}</span>
    </div>
  `;
  }

  private htmlPainel(dados: any) {
    const maiorFunil = Math.max(
      Number(dados.contatosAtivos || 0),
      Number(dados.totalPropostas || 0),
      Number(dados.vendasDoMes || 0),
      1,
    );

    return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          * { box-sizing: border-box; }

          body {
            margin: 0;
            background: #ffffff;
            color: #0f3f4a;
            font-family: Arial, sans-serif;
          }

          .page {
            width: 180mm;
            margin: 0 auto;
            padding: 8mm 0;
          }

          header {
            border-bottom: 1px solid #d8d2c7;
            padding-bottom: 14px;
            margin-bottom: 26px;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
          }

          .brand {
            font-size: 20px;
            font-weight: 900;
            letter-spacing: 1px;
          }

          .subbrand {
            margin-top: 3px;
            color: #c99a4a;
            font-size: 8px;
            font-weight: 900;
            letter-spacing: 5px;
          }

          .doc-info {
            text-align: right;
            font-size: 11px;
            font-weight: 700;
          }

          .title {
            text-align: center;
            margin-bottom: 26px;
          }

          .title h1 {
            margin: 0;
            font-size: 23px;
            font-weight: 900;
            text-transform: uppercase;
          }

          .title p {
            margin: 6px 0 0;
            color: #c99a4a;
            font-size: 9px;
            font-weight: 900;
            letter-spacing: 4px;
            text-transform: uppercase;
          }

          .cards {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 26px;
          }

          .card {
            border-left: 5px solid #0f3f4a;
            background: #f7f5f0;
            padding: 12px;
          }

          .card.gold {
            border-left-color: #c99a4a;
          }

          .card.green {
            border-left-color: #55705a;
          }

          .label {
            font-size: 8px;
            font-weight: 900;
            text-transform: uppercase;
            color: #667;
          }

          .value {
            margin-top: 5px;
            font-size: 18px;
            font-weight: 900;
            color: #0f3f4a;
          }

          h2 {
            margin: 0 0 12px;
            padding-bottom: 6px;
            border-bottom: 2px solid #0f3f4a;
            font-size: 13px;
            font-weight: 900;
            text-transform: uppercase;
          }

          .bar-row {
            margin-bottom: 12px;
          }

          .bar-top {
            display: flex;
            justify-content: space-between;
            margin-bottom: 5px;
            font-size: 11px;
            font-weight: 900;
          }

          .bar-track {
            height: 10px;
            overflow: hidden;
            border-radius: 99px;
            background: #e8e3da;
          }

          .bar {
            height: 100%;
            border-radius: 99px;
            background: #0f3f4a;
          }

          .bar.gold {
            background: #c99a4a;
          }

          .bar.green {
            background: #55705a;
          }

          footer {
            margin-top: 32px;
            border-top: 1px solid #d8d2c7;
            padding-top: 10px;
            text-align: center;
            font-size: 9px;
            color: #0f3f4a;
          }
        </style>
      </head>

      <body>
        <main class="page">
          <header>
            <div>
              <div class="brand">DOMU</div>
              <div class="subbrand">DADOS IMOBILIÁRIOS</div>
            </div>

            <div class="doc-info">
              Relatório Geral<br />
              ${this.valor(dados.dataGeracao)}
            </div>
          </header>

          <div class="title">
            <h1>Painel Geral</h1>
            <p>Resumo executivo</p>
          </div>

          <section class="cards">
            ${this.painelCard("Vendas do mês", dados.vendasDoMes, "green")}
            ${this.painelCard("Propostas abertas", dados.totalPropostas, "gold")}
            ${this.painelCard("Contatos ativos", dados.contatosAtivos)}
            ${this.painelCard("Taxa de conversão", dados.taxaConversao)}
            ${this.painelCard("Comissões a receber", dados.comissaoAReceber, "gold")}
          </section>

          <section>
            <h2>Funil comercial</h2>
            ${this.painelBar("Contatos", dados.contatosAtivos, maiorFunil)}
            ${this.painelBar("Propostas", dados.totalPropostas, maiorFunil, "gold")}
            ${this.painelBar("Vendas", dados.vendasDoMes, maiorFunil, "green")}
          </section>

          <footer>
            Relatório gerado pelo DOMU.
          </footer>
        </main>
      </body>
    </html>
  `;
  }

  private painelCard(label: string, value: any, className = "") {
    return `
    <div class="card ${className}">
      <div class="label">${label}</div>
      <div class="value">${this.valor(value)}</div>
    </div>
  `;
  }

  private painelBar(label: string, value: any, max: number, className = "") {
    const numero = Number(value || 0);
    const width = numero > 0 ? Math.max((numero / max) * 100, 8) : 0;

    return `
    <div class="bar-row">
      <div class="bar-top">
        <span>${label}</span>
        <span>${this.valor(value)}</span>
      </div>
      <div class="bar-track">
        <div class="bar ${className}" style="width: ${width}%"></div>
      </div>
    </div>
  `;
  }

  private item(label: string, value: any) {
    return `
      <div>
        <div class="item-label">${label}</div>
        <div class="item-value">${this.valor(value)}</div>
      </div>
    `;
  }
}