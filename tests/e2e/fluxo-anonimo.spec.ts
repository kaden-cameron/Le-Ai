import { expect, test, type Page } from "@playwright/test";
import { readdirSync } from "node:fs";
import path from "node:path";

const fx = (f: string) => path.join(__dirname, "../fixtures", f);
const SHOTS = path.join(__dirname, "../../test-results/evidencias");

/** Visible-text check for leftover English UI words (heuristic for AC-02). */
const ENGLISH = /\b(Upload|Submit|Loading|Error|Sign in|Sign up|Log in|Logout|Settings|Delete|Save|Cancel|Next|Back|Home|Search|Learn more|Click here|Welcome)\b/;

async function noHorizontalScroll(page: Page) {
  const [sw, iw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(sw, "página não deve rolar para o lado").toBeLessThanOrEqual(iw + 1);
}

test("analisa contrato de aluguel em PDF, mostra fontes e responde pergunta (sem cadastro)", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Entenda seu contrato antes de assinar");
  await noHorizontalScroll(page);
  // the native (browser-language) file button must be hidden; a PT-BR one is shown
  await expect(page.locator("label.file-btn")).toHaveText("Escolher arquivo ou tirar foto");
  expect(await page.locator("#arquivo").evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
  await page.setInputFiles("#arquivo", fx("aluguel.pdf"));
  await page.getByRole("button", { name: "Analisar documento" }).click();
  await expect(page.getByRole("heading", { name: /Resultado: Contrato de aluguel/ })).toBeVisible({ timeout: 60_000 });

  // Summary + flags
  await expect(page.getByText("R$ 900,00").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "O contrato parece pedir mais de uma garantia" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Caução maior que três aluguéis" })).toBeVisible();
  await expect(page.locator(".badge", { hasText: "Possível problema" }).first()).toBeVisible();
  // Uncertainty + not legal advice
  await expect(page.getByText(/Nenhum deles é uma violação confirmada/)).toBeVisible();
  await expect(page.getByText(/não é parecer jurídico/)).toBeVisible();
  // Personal data masked in excerpts
  await expect(page.locator("body")).not.toContainText("123.456.789-09");

  // Source links point to official pages and open safely
  const links = page.locator(".cites a");
  expect(await links.count()).toBeGreaterThan(5);
  for (const href of await links.evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).href)))
    expect(href).toMatch(/^https:\/\/(www\.)?(planalto\.gov\.br|scon\.stj\.jus\.br)\//);
  await expect(links.first()).toHaveAttribute("rel", /noopener/);

  // Follow-up chat
  await page.getByLabel("Sua pergunta").fill("Posso ter fiador e caução ao mesmo tempo?");
  await page.getByRole("button", { name: "Perguntar" }).click();
  const answer = page.locator(".msg.assistant").last();
  await expect(answer).toContainText("Trechos do seu documento", { timeout: 30_000 });
  await expect(answer).toContainText(/fiador/);
  await expect(answer.locator("a").first()).toHaveAttribute("href", /planalto\.gov\.br/);

  expect(await page.locator("body").innerText()).not.toMatch(ENGLISH);
  await noHorizontalScroll(page);
  await page.screenshot({ path: path.join(SHOTS, `aluguel-${info.project.name}.png`), fullPage: true });
});

test("lê foto de contrato financeiro por OCR", async ({ page }, info) => {
  await page.goto("/");
  await page.setInputFiles("#arquivo", fx("financeiro-foto.png"));
  await page.getByRole("button", { name: "Analisar documento" }).click();
  await expect(page.getByRole("heading", { name: /Resultado: Contrato financeiro/ })).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("Texto lido de imagem (OCR).")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Multa por atraso acima de 2%" })).toBeVisible();
  await expect(page.getByText(/Algumas palavras ou números podem ter sido lidos errado/)).toBeVisible();
  expect(await page.locator("body").innerText()).not.toMatch(ENGLISH);
  await noHorizontalScroll(page);
  await page.screenshot({ path: path.join(SHOTS, `financeiro-foto-${info.project.name}.png`), fullPage: true });
});

test("analisa PDF escaneado (sem texto) por OCR", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#arquivo", fx("aluguel-escaneado.pdf"));
  await page.getByRole("button", { name: "Analisar documento" }).click();
  await expect(page.getByRole("heading", { name: /Resultado: Contrato de aluguel/ })).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText("Texto lido de imagem (OCR).")).toBeVisible();
});

test("arquivo inválido mostra erro claro em português", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles("#arquivo", fx("falso.pdf"));
  await page.getByRole("button", { name: "Analisar documento" }).click();
  await expect(page.locator("p.error[role=alert]")).toHaveText("Formato não aceito. Envie um PDF ou uma foto (JPG, PNG ou WEBP).");
});

test("páginas de informação estão em português e sem rolagem lateral", async ({ page }) => {
  for (const url of ["/sobre", "/privacidade", "/entrar"]) {
    await page.goto(url);
    expect(await page.locator("body").innerText()).not.toMatch(ENGLISH);
    await noHorizontalScroll(page);
  }
  await page.goto("/entrar");
  await expect(page.getByText(/As contas não estão disponíveis neste servidor/)).toBeVisible();
});

test.afterAll(() => {
  const dir = process.env.LPM_TMP_DIR;
  if (dir) expect(readdirSync(dir).filter((n) => n.startsWith("lpm-")), "arquivos temporários devem ser apagados").toEqual([]);
});
