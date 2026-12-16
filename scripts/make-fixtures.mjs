// Generates SYNTHETIC test documents (fake people, fake numbers) in tests/fixtures/.
// Run: npm run fixtures   (needs `pdftoppm` for the scanned versions)
import { PDFDocument, StandardFonts } from "pdf-lib";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("tests/fixtures");
mkdirSync(OUT, { recursive: true });

const ALUGUEL = `CONTRATO DE LOCAÇÃO RESIDENCIAL
LOCADOR: Fulano de Tal Exemplo, CPF 123.456.789-09, telefone (21) 99876-5432.
LOCATÁRIA: Beltrana Souza Exemplo, CPF 987.654.321-00, residente na Rua Exemplo, 100, CEP 20000-000.
CLÁUSULA 1 - O imóvel situado na Rua Fictícia, 45, casa 2, é alugado para fins residenciais.
CLÁUSULA 2 - O prazo da locação é de 30 (trinta) meses, com início em 1º de fevereiro de 2027.
CLÁUSULA 3 - O aluguel mensal será de R$ 900,00 (novecentos reais), pago até o dia 5 de cada mês.
CLÁUSULA 4 - O valor do aluguel será reajustado semestralmente pelo IGP-M.
CLÁUSULA 5 - Como garantia, a LOCATÁRIA entregará caução de 4 (quatro) meses de aluguel e apresentará fiador com imóvel próprio.
CLÁUSULA 6 - O primeiro e o segundo mês de aluguel deverão ser pagos antecipadamente, no ato da assinatura.
CLÁUSULA 7 - Em caso de devolução do imóvel antes do término do prazo, a LOCATÁRIA pagará multa de 3 (três) aluguéis.
CLÁUSULA 8 - A LOCATÁRIA renuncia a qualquer indenização por benfeitorias, que ficarão incorporadas ao imóvel.
CLÁUSULA 9 - As despesas extraordinárias de condomínio serão pagas pela LOCATÁRIA.
CLÁUSULA 10 - Fica eleito o foro da Comarca do Rio de Janeiro.`;

const FINANCEIRO = `CONTRATO DE EMPRÉSTIMO PESSOAL
CREDOR: Financeira Exemplo S.A., CNPJ 12.345.678/0001-90.
DEVEDOR: Ciclano Exemplo, CPF 111.444.777-35, e-mail ciclano@exemplo.com.
CLÁUSULA 1 - O valor do empréstimo é de R$ 3.000,00 (três mil reais), creditado na conta 123456-7.
CLÁUSULA 2 - O DEVEDOR pagará 24 (vinte e quatro) parcelas mensais de R$ 245,00.
CLÁUSULA 3 - É obrigatória a contratação do seguro prestamista oferecido pela CREDORA como condição para a liberação do crédito.
CLÁUSULA 4 - Em caso de atraso, incidirá multa de 10% sobre o valor da parcela, além de juros de mora.
CLÁUSULA 5 - Não será permitida a liquidação antecipada do saldo devedor.
CLÁUSULA 6 - O atraso de qualquer parcela implicará o vencimento antecipado de todas as parcelas.
CLÁUSULA 7 - O DEVEDOR renuncia a quaisquer direitos de contestar os valores cobrados.`;

function wrap(text, max = 92) {
  const lines = [];
  for (const para of text.split("\n")) {
    let cur = "";
    for (const w of para.split(" ")) {
      if ((cur + " " + w).trim().length > max) {
        lines.push(cur.trim());
        cur = w;
      } else cur += " " + w;
    }
    lines.push(cur.trim(), "");
  }
  return lines;
}

async function textPdf(text, file) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([595, 842]);
  let y = 800;
  for (const line of wrap(text)) {
    if (y < 50) {
      page = doc.addPage([595, 842]);
      y = 800;
    }
    page.drawText(line, { x: 40, y, size: 11, font });
    y -= 16;
  }
  writeFileSync(path.join(OUT, file), await doc.save());
}

async function scannedPdfFrom(pngPath, file) {
  const doc = await PDFDocument.create();
  const png = await doc.embedPng(readFileSync(pngPath));
  const page = doc.addPage([595, 842]);
  page.drawImage(png, { x: 0, y: 0, width: 595, height: 842 });
  writeFileSync(path.join(OUT, file), await doc.save());
}

await textPdf(ALUGUEL, "aluguel.pdf");
await textPdf(FINANCEIRO, "financeiro.pdf");
await textPdf("Lista de compras: arroz, feijão, café, pão e leite. Lembrar de ligar para a escola amanhã.", "nao-contrato.pdf");
// "photo": rasterize the rental contract page
execFileSync("pdftoppm", ["-r", "150", "-png", "-singlefile", path.join(OUT, "aluguel.pdf"), path.join(OUT, "aluguel-foto")]);
await scannedPdfFrom(path.join(OUT, "aluguel-foto.png"), "aluguel-escaneado.pdf");
execFileSync("pdftoppm", ["-r", "150", "-png", "-singlefile", path.join(OUT, "financeiro.pdf"), path.join(OUT, "financeiro-foto")]);
writeFileSync(path.join(OUT, "falso.pdf"), "isto não é um pdf de verdade");
rmSync(path.join(OUT, "tmp"), { recursive: true, force: true });
console.log("fixtures ok:", OUT);
