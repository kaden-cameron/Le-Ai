import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";

test("sem violações graves de acessibilidade (axe) na página inicial e no resultado", async ({ page }) => {
  for (const url of ["/", "/sobre", "/privacidade", "/entrar"]) {
    await page.goto(url);
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
    expect(r.violations.map((v) => `${url}: ${v.id} (${v.nodes.length})`)).toEqual([]);
  }
  await page.goto("/");
  await page.setInputFiles("#arquivo", path.join(__dirname, "../fixtures/aluguel.pdf"));
  await page.getByRole("button", { name: "Analisar documento" }).click();
  await expect(page.getByRole("heading", { name: /Resultado:/ })).toBeVisible({ timeout: 60_000 });
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  expect(r.violations.map((v) => `resultado: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.target}`)).toEqual([]);
});
