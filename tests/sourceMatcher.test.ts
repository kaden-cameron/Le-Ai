import { describe, expect, it } from "vitest";
import {
  getCitationsForFlag,
  getRulesForFlag,
  matchComplaints,
  matchLegalSources,
  matchSourcesAndComplaints,
  normalizeText,
} from "@/lib/sourceMatcher";
import { getDemoSample } from "@/data/demo_samples";
import { COMPLAINTS_DISCLAIMER_PTBR, DOCUMENT_TYPES, FLAG_CODES } from "@/types/analysis";
import { makeCompany, makeDoc } from "./helpers";

const ids = (items: { id: string }[]) => items.map((i) => i.id);

describe("normalizeText", () => {
  it("strips accents, case and punctuation", () => {
    expect(normalizeText("  Itaú   Unibanco S.A. — (Cartões) ")).toBe("itau unibanco s.a cartoes");
    expect(normalizeText("TIM S.A.")).toBe("tim s.a");
  });
});

describe("matchComplaints", () => {
  it.each([
    ["ENEL DISTRIBUIÇÃO SÃO PAULO", "Enel Distribuição São Paulo"],
    ["Enel", "Enel Distribuição São Paulo"],
    ["Sabesp", "Sabesp — Companhia de Saneamento Básico do Estado de São Paulo"],
    ["Lojas Renner S.A.", "Realize Crédito (Cartão Renner)"],
    ["C&A Modas Ltda", "Bradesco (inclui Bradescard, cartão C&A)"],
    ["Itaú Unibanco S.A.", "Itaú Unibanco"],
    ["TIM S.A.", "TIM"],
    ["Banco Pan S.A.", "Banco Pan (BTG Pactual)"],
    ["Caixa Econômica Federal", "Caixa Econômica Federal"],
  ])("matches %s", (name, expected) => {
    expect(matchComplaints(name, null)?.companyMatched).toBe(expected);
  });

  it.each([
    "Financeira Exemplo S.A. (fictícia)",
    "Cartão Loja Bairro Feliz",
    "Banco Exemplo",
    "Pandora Joias Ltda",
    "Agência Estrela Produções Artísticas (fictícia)",
    "Timbó Materiais de Construção",
    "Caixa d'Água Perus Ltda",
  ])("does not falsely match %s", (name) => {
    expect(matchComplaints(name, null)).toBeNull();
  });

  it("matches by CNPJ root even without a name", () => {
    expect(matchComplaints(null, "61.695.227/0001-93")?.companyMatched).toBe("Enel Distribuição São Paulo");
  });

  it("uses the verified Receita Federal name", () => {
    const company = makeCompany({
      cnpj: "11222333000181",
      razaoSocial: "ELETROPAULO METROPOLITANA ELETRICIDADE DE SAO PAULO S.A.",
    });
    expect(matchComplaints(null, null, company)?.companyMatched).toBe("Enel Distribuição São Paulo");
  });

  it("ignores placeholder names from unavailable lookups", () => {
    const company = makeCompany({
      cnpj: "11222333000181",
      razaoSocial: "Consulta à Receita Federal indisponível no momento",
      dataSource: "unavailable",
    });
    expect(matchComplaints(null, null, company)).toBeNull();
  });

  it("always carries the mandatory disclaimer", () => {
    expect(matchComplaints("Enel", null)?.legalDisclaimer).toBe(COMPLAINTS_DISCLAIMER_PTBR);
  });

  it("returns null when there is nothing to match", () => {
    expect(matchComplaints(null, null)).toBeNull();
    expect(matchComplaints("   ", null)).toBeNull();
  });
});

describe("matchLegalSources", () => {
  it("keeps legislation and official guidance strictly separated", () => {
    for (const docType of DOCUMENT_TYPES) {
      for (const flag of FLAG_CODES) {
        const { legislation, officialGuidance } = matchLegalSources(makeDoc({ docType, detectedFlags: [flag] }));
        expect(legislation.every((s) => s.category === "legislation")).toBe(true);
        expect(officialGuidance.every((s) => s.category === "official_guidance")).toBe(true);
      }
    }
  });

  it("always includes a free referral body (Procon-SP or Defensoria)", () => {
    for (const docType of DOCUMENT_TYPES) {
      for (const flags of [[], ...FLAG_CODES.map((f) => [f])]) {
        const { officialGuidance } = matchLegalSources(makeDoc({ docType, detectedFlags: flags }));
        expect(ids(officialGuidance).some((id) => id === "procon_sp_guide" || id === "defensoria_sp_guide")).toBe(true);
      }
    }
  });

  it("finds at least one source for every flag on every document type", () => {
    for (const docType of DOCUMENT_TYPES) {
      for (const flag of FLAG_CODES) {
        expect(getRulesForFlag(flag, docType).length).toBeGreaterThan(0);
        expect(getCitationsForFlag(flag, docType).length).toBeGreaterThan(0);
      }
    }
  });

  it("returns generic sources when nothing was flagged", () => {
    const { legislation, officialGuidance } = matchLegalSources(makeDoc());
    expect(ids(legislation)).toEqual(["cdc_art_46_47"]);
    expect(ids(officialGuidance)).toContain("procon_sp_guide");
  });

  it("returns no duplicates", () => {
    const { legislation, officialGuidance } = matchLegalSources(makeDoc({ detectedFlags: [...FLAG_CODES] }));
    const all = [...ids(legislation), ...ids(officialGuidance)];
    expect(new Set(all).size).toBe(all.length);
  });

  it("covers the rental guarantee rule", () => {
    const { legislation, officialGuidance } = matchLegalSources(
      makeDoc({ docType: "rental_contract", detectedFlags: ["illegal_double_rental_guarantee"] }),
    );
    expect(ids(legislation)).toEqual(["lei_inquilinato_art_37", "lei_inquilinato_art_38"]);
    expect(ids(officialGuidance)).toEqual(["defensoria_sp_guide"]);
  });

  it("infers interest sources from an extracted rate", () => {
    const { legislation } = matchLegalSources(makeDoc({ docType: "credit_card_or_loan", monthlyInterestRatePct: 12 }));
    expect(ids(legislation)).toContain("cdc_art_52");
  });
});

describe("demo documents end-to-end (offline)", () => {
  it("music contract cites Civil Code penalty rules and the Defensoria, nothing about energy", () => {
    const demo = getDemoSample("demo_music_contract");
    expect(demo).toBeDefined();
    const sources = matchSourcesAndComplaints(demo!.extracted, null);
    expect(ids(sources.legislation)).toEqual(expect.arrayContaining(["cc_art_423", "cc_art_412", "cc_art_413", "cdc_art_51"]));
    expect(ids(sources.officialGuidance)).toContain("defensoria_sp_guide");
    expect(ids(sources.officialGuidance).some((id) => id.startsWith("aneel"))).toBe(false);
    expect(sources.consumerComplaints).toBeNull();
  });

  it("store card cites credit-information rights, the interest cap and the BCB rule", () => {
    const sources = matchSourcesAndComplaints(getDemoSample("demo_store_card")!.extracted, null);
    expect(ids(sources.legislation)).toEqual(
      expect.arrayContaining(["cdc_art_52", "cdc_art_54b", "lei_14690_2023_rotativo", "cdc_art_54"]),
    );
    expect(ids(sources.officialGuidance)).toEqual(expect.arrayContaining(["bcb_cartao_rotativo", "procon_sp_guide"]));
    expect(sources.consumerComplaints).toBeNull();
  });

  it("energy notice cites shutoff and solar legislation, ANEEL guidance and Enel complaints", () => {
    const sources = matchSourcesAndComplaints(getDemoSample("demo_energy_solar")!.extracted, null);
    expect(ids(sources.legislation)).toEqual(expect.arrayContaining(["lei_8987_art_6", "lei_14300_2022", "cdc_art_22"]));
    expect(ids(sources.officialGuidance)).toEqual(
      expect.arrayContaining(["aneel_ren_1000_corte", "aneel_ren_1000_solar", "aneel_ren_1000_toi", "aneel_ouvidoria_guide"]),
    );
    expect(sources.consumerComplaints?.companyMatched).toBe("Enel Distribuição São Paulo");
    expect(sources.consumerComplaints?.sourceKind).toBe("procon_sindec");
    expect(sources.consumerComplaints?.totalComplaints).toBe(1157);
    expect(sources.consumerComplaints?.nationalRank).toBe(17);
  });
});

describe("legal rule fit (reviewed 2026-12-19)", () => {
  it("music contract cites lesão, good faith and payment for services", () => {
    const sources = matchSourcesAndComplaints(getDemoSample("demo_music_contract")!.extracted, null);
    expect(ids(sources.legislation)).toEqual(expect.arrayContaining(["cc_art_157", "cc_art_422", "cc_art_596"]));
  });

  it("store card cites the unilateral-change items of CDC art. 51 and not the essential-services rule", () => {
    const sources = matchSourcesAndComplaints(getDemoSample("demo_store_card")!.extracted, null);
    expect(ids(sources.legislation)).toContain("cdc_art_51_x_xiii");
    expect(ids(sources.legislation)).not.toContain("cdc_art_22");
  });

  it("only uses the penalty-reduction rule for penalty-type clauses", () => {
    const { legislation } = matchLegalSources(makeDoc({ detectedFlags: ["long_exclusivity_lockin"] }));
    expect(ids(legislation)).not.toContain("cc_art_413");
  });
});

describe("laws for the new problem types", () => {
  it("cites renunciation rules for a rights waiver", () => {
    const { legislation } = matchLegalSources(makeDoc({ docType: "music_or_service_contract", detectedFlags: ["rights_waiver"] }));
    expect(ids(legislation)).toEqual(expect.arrayContaining(["cdc_art_51_i", "cc_art_424"]));
  });

  it("cites the Copyright Law and image rights for a rights transfer", () => {
    const { legislation } = matchLegalSources(
      makeDoc({ docType: "music_or_service_contract", detectedFlags: ["copyright_or_image_rights_transfer"] }),
    );
    expect(ids(legislation)).toEqual(expect.arrayContaining(["lei_9610_direitos_autorais", "cc_art_20"]));
  });

  it("cites CDC 52 when the late fee read from the document is above 2%", () => {
    const { legislation } = matchLegalSources(makeDoc({ docType: "music_or_service_contract", lateFeePct: 20 }));
    expect(ids(legislation)).toContain("cdc_art_52");
  });

  it("does not cite the CDC late-fee cap for a rental contract", () => {
    const { legislation } = matchLegalSources(
      makeDoc({ docType: "rental_contract", lateFeePct: 10, detectedFlags: ["excessive_late_fee"] }),
    );
    expect(ids(legislation)).not.toContain("cdc_art_52");
  });

  it("cites the arbitration and one-sided cancellation items of CDC art. 51", () => {
    const { legislation } = matchLegalSources(makeDoc({ docType: "other", detectedFlags: ["unclear_or_one_sided_terms"] }));
    expect(ids(legislation)).toContain("cdc_art_51_vii_xi");
  });

  it("cites the penalty rules for an exit fine", () => {
    const { legislation } = matchLegalSources(makeDoc({ docType: "music_or_service_contract", detectedFlags: ["excessive_exit_penalty"] }));
    expect(ids(legislation)).toEqual(expect.arrayContaining(["cc_art_412", "cc_art_413"]));
  });
});

describe("Tarifa Social de Energia (Lei 15.235/2025)", () => {
  it("is offered on the power notice demo, with how it was verified", () => {
    const sources = matchSourcesAndComplaints(getDemoSample("demo_energy_solar")!.extracted, null);
    const tarifa = sources.legislation.find((s) => s.id === "tarifa_social_energia");
    expect(tarifa?.citation).toMatch(/15\.235\/2025/);
    expect(tarifa?.verification).toBe("official_text");
  });

  it("is not offered on a card contract", () => {
    const sources = matchSourcesAndComplaints(getDemoSample("demo_store_card")!.extracted, null);
    expect(ids(sources.legislation)).not.toContain("tarifa_social_energia");
  });
});

describe("Banco Central complaint ranking", () => {
  it("matches a store card by the store's name and returns official figures", () => {
    const stats = matchComplaints("Cartão Pernambucanas", null);
    expect(stats?.companyMatched).toBe("Pefisa (Cartão Pernambucanas)");
    expect(stats?.sourceKind).toBe("bcb_ranking");
    expect(stats?.totalComplaints).toBe(930);
    expect(stats?.validComplaints).toBe(160);
    expect(stats?.complaintIndexPerMillionClients).toBe(77.48);
    expect(stats?.nationalRank).toBeNull();
    expect(stats?.sourceName).toMatch(/Banco Central/);
  });

  it("matches banks by name", () => {
    expect(matchComplaints("NU PAGAMENTOS S.A.", null)?.companyMatched).toBe("Nubank (Nu Pagamentos)");
    expect(matchComplaints("Lojas Renner S.A.", null)?.companyMatched).toBe("Realize Crédito (Cartão Renner)");
    expect(matchComplaints("Banco Bradesco Cartões", null)?.sourceKind).toBe("bcb_ranking");
  });

  it("keeps the institution's own name when the BCB does not publish an index", () => {
    const stats = matchComplaints("Cartão Riachuelo", null);
    expect(stats?.complaintIndexPerMillionClients).toBeNull();
    expect(stats?.totalComplaints).toBe(1232);
  });

  it("does not match generic financial words", () => {
    expect(matchComplaints("Financeira Exemplo S.A. (fictícia)", null)).toBeNull();
    expect(matchComplaints("Banco", null)).toBeNull();
  });
});
