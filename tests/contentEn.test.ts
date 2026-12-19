import { describe, expect, it } from "vitest";
import caseStudiesData from "@/data/case_studies.json";
import legalRulesData from "@/data/legal_rules.json";
import localResourcesData from "@/data/local_resources.json";
import * as contentEn from "@/data/content_en";
import {
  ACTION_STEP_TITLES_EN,
  AUTHOR_LABELS_EN,
  CASE_STUDIES_EN,
  COMMUNITY_ISSUES_EN,
  LEGAL_RULES_EN,
  LOCAL_RESOURCES_EN,
  localizeActionStep,
  localizeCaseStudy,
  localizeCommunityIssue,
  localizeLocalResource,
  localizeSource,
} from "@/data/content_en";
import { AUTHOR_LABELS } from "@/lib/communityStore";
import { buildDeterministicNextSteps } from "@/lib/plainOrientation";
import type {
  CaseStudiesFile,
  FlagCode,
  LegalRulesFile,
  LocalResourcesFile,
  VerifiedAnalysisData,
} from "@/types/analysis";
import { DOCUMENT_TYPES } from "@/types/analysis";
import { makeCompany, makeDoc } from "./helpers";

const cases = caseStudiesData as CaseStudiesFile;
const legal = legalRulesData as LegalRulesFile;
const resources = localResourcesData as LocalResourcesFile;
const allResources = [...resources.officialChannels.items, ...resources.communityChannels.items];

const FORBIDDEN_EN = /illegal|abusive|\bnull\b|\bvoid\b|fraud|\bscam|guaranteed win/i;

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectStrings);
  if (value && typeof value === "object") return Object.values(value).flatMap(collectStrings);
  return [];
}

describe("English content coverage", () => {
  it("has an English entry for every case study, with matching next steps", () => {
    for (const study of cases.caseStudies) {
      const en = CASE_STUDIES_EN[study.id];
      expect(en, study.id).toBeDefined();
      expect(en.nextSteps, study.id).toHaveLength(study.nextSteps.length);
      expect(en.complaintsNote === null, study.id).toBe(study.complaintsNotePtBr === null);
    }
  });

  it("has an English entry for every community issue and seeded comment", () => {
    for (const issue of cases.communityIssues) {
      const en = COMMUNITY_ISSUES_EN[issue.id];
      expect(en, issue.id).toBeDefined();
      for (const comment of issue.comments) {
        expect(en.comments[comment.id], `${issue.id}/${comment.id}`).toBeDefined();
      }
    }
  });

  it("has an English entry for every legislation and official guidance item", () => {
    for (const rule of legal.rules) {
      const en = LEGAL_RULES_EN[rule.id];
      expect(en, rule.id).toBeDefined();
      if (rule.applicabilityNotePtBr) expect(en.applicabilityNote, rule.id).toBeTruthy();
    }
  });

  it("has an English entry for every local resource", () => {
    for (const item of allResources) {
      const en = LOCAL_RESOURCES_EN[item.id];
      expect(en, item.id).toBeDefined();
      if (item.addressHint) expect(en.addressHint, item.id).toBeTruthy();
    }
  });

  it("has English labels for every community author label", () => {
    AUTHOR_LABELS.forEach((label) => expect(AUTHOR_LABELS_EN[label], label).toBeTruthy());
  });

  it("translates every deterministic next step", () => {
    const flagSets: FlagCode[][] = [[], ["power_diversion_accusation"], ["solar_grid_connection_dispute"]];
    for (const docType of DOCUMENT_TYPES) {
      for (const detectedFlags of flagSets) {
        const data = {
          extracted: makeDoc({ docType, detectedFlags }),
          companyCheck: makeCompany({ situacaoCadastral: "BAIXADA" }),
        } as unknown as VerifiedAnalysisData;
        for (const step of buildDeterministicNextSteps(data)) {
          expect(ACTION_STEP_TITLES_EN[step.title], step.title).toBeTruthy();
          const en = localizeActionStep(step, true);
          expect(en.description, step.description).not.toBe(step.description);
        }
      }
    }
  });

  it("never uses legal verdict words in English text", () => {
    const strings = collectStrings(Object.values(contentEn).filter((value) => typeof value !== "function"));
    expect(strings.length).toBeGreaterThan(100);
    for (const text of strings) expect(text, text).not.toMatch(FORBIDDEN_EN);
  });
});

describe("English localization helpers", () => {
  it("keep Portuguese untouched when English is off", () => {
    const study = cases.caseStudies[0];
    expect(localizeCaseStudy(study, false)).toBe(study);
    const issue = cases.communityIssues[0];
    expect(localizeCommunityIssue(issue, false)).toBe(issue);
    expect(localizeLocalResource(allResources[0], false)).toBe(allResources[0]);
    expect(localizeSource(legal.rules[0], false)).toBe(legal.rules[0]);
  });

  it("swap in English text but keep ids, citations, phones and URLs", () => {
    const study = cases.caseStudies.find((s) => s.nextSteps.some((step) => step.phone))!;
    const en = localizeCaseStudy(study, true);
    expect(en.title).toBe(CASE_STUDIES_EN[study.id].title);
    expect(en.nextSteps.map((s) => [s.phone, s.url, s.institutionName])).toEqual(
      study.nextSteps.map((s) => [s.phone, s.url, s.institutionName]),
    );

    const rule = legal.rules[0];
    const enRule = localizeSource(rule, true);
    expect(enRule.citation).toBe(rule.citation);
    expect(enRule.summaryPtBr).toBe(LEGAL_RULES_EN[rule.id].summary);
  });

  it("fall back to Portuguese when an English entry is missing", () => {
    const study = { ...cases.caseStudies[0], id: "case_without_translation" };
    expect(localizeCaseStudy(study, true)).toBe(study);
    const rule = { ...legal.rules[0], id: "rule_without_translation" };
    expect(localizeSource(rule, true)).toBe(rule);
    const step = { title: "Passo novo", description: "Descrição nova." };
    expect(localizeActionStep(step, true)).toEqual(step);
  });
});
