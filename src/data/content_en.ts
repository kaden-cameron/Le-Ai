import type {
  ActionStep,
  CaseStudy,
  CommunityComment,
  CommunityIssue,
  LocalResource,
  LocalResourceGroup,
  LocalResourcesFile,
  VerifiedSourceItem,
} from "@/types/analysis";

export interface CaseStudyEn {
  title: string;
  anonymizedPersona: string;
  situation: string;
  plainLesson: string;
  complaintsNote: string | null;
  nextSteps: { title: string; description: string }[];
  tags: string[];
}

export interface CommunityIssueEn {
  title: string;
  description: string;
  comments: Record<string, { authorLabel: string; text: string }>;
}

export interface LegalRuleEn {
  title: string;
  summary: string;
  applicabilityNote?: string;
}

export interface LocalResourceEn {
  name?: string;
  description: string;
  addressHint?: string;
}

export const ANONYMIZATION_NOTICE_EN =
  "All cases are illustrative and anonymized: names of people, companies and private details were changed or removed.";

export const COMPLAINTS_DISCLAIMER_EN =
  "Complaints show a company's customer service history, but they do not prove that a clause or charge breaks the law.";

export const PROFESSIONAL_REFERRAL_NOTICE_EN =
  "This is general guidance, not a legal opinion. Before you decide, check with a professional: São Paulo Public Defender's Office (0800 773 4340), Procon-SP (151) or a lawyer registered with the OAB (Brazilian Bar Association).";

export const CASE_STUDIES_EN: Record<string, CaseStudyEn> = {
  case_music_agency_target: {
    title: "Talent agency contract with a high money target",
    anonymizedPersona: "Independent musician from the Northwest Zone — illustrative case",
    situation:
      "A musician got a 24-month contract from a made-up agency (\"Agência Estrela Produções\"). One clause said that if he did not earn a minimum target from shows, he would have to pay the difference out of his own pocket, with a fine of up to R$ 20,000. Another clause asked him to help promote and set up other artists' events, without saying how much he would be paid.",
    plainLesson:
      "Before you sign, do the math: can you reach the target with your real show schedule? If not, how much comes out of your pocket each month? Extra tasks without clear pay and long exclusive periods are worth talking about and, if possible, having a professional review. Very high fines can be negotiated.",
    complaintsNote: null,
    nextSteps: [
      {
        title: "Ask for a copy and time to read",
        description: "You have the right to take the contract home and read it calmly before you sign.",
      },
      {
        title: "Get free advice",
        description: "Take the contract to the Public Defender's Office (Defensoria Pública) if you meet the income rules.",
      },
    ],
    tags: ["music", "agency", "fine", "target", "exclusivity", "artist"],
  },
  case_store_card_interest: {
    title: "Store card with high interest and a hidden yearly fee",
    anonymizedPersona: "Perus resident who works in retail — illustrative case",
    situation:
      "At a store checkout, she was offered a card \"with no yearly fee\". In the fine print of the offer, there was a monthly upkeep fee and revolving credit interest far above the Central Bank average. After three months of paying only the minimum, the debt had grown a lot.",
    plainLesson:
      "Paying only the card minimum makes the debt grow fast, because the rest goes into revolving credit. The store must tell you up front the interest per month and per year and the total cost (CET). Debt can only stay in revolving credit until the next bill, and interest and charges cannot go above the original debt. Compare with the Central Bank average and, if the debt has already grown, go to Procon to negotiate.",
    complaintsNote:
      "Store card companies show up often on Consumidor.gov.br. This shows their customer service history, but on its own it does not prove that a specific charge is wrong.",
    nextSteps: [
      {
        title: "Ask for the CET in writing",
        description: "Ask the store for the Total Effective Cost (CET) and the fee table before you accept.",
      },
      {
        title: "Negotiate with help from Procon",
        description: "If the debt has already grown, Procon-SP can give advice and help both sides reach a deal.",
      },
    ],
    tags: ["card", "store", "interest", "revolving", "yearly fee", "fee"],
  },
  case_solar_shutoff: {
    title: "Shutoff notice and a meter accusation after installing solar power",
    anonymizedPersona: "Perus family that installed solar panels — illustrative case",
    situation:
      "After installing solar panels, a family got a notice from the power company about a \"usage mismatch\", an Inspection Report (TOI) and a \"usage recovery\" charge, with a threat to cut the power if they did not pay.",
    plainLesson:
      "Solar power at home is allowed, but connecting it to the grid must be requested and approved by the power company. If they say something is wrong with your meter, you have the right to a copy of the TOI, to be there during the inspection and to tell your side. Cutting power for an unpaid bill needs advance notice and cannot be done on a Friday, weekend or holiday.",
    complaintsNote:
      "Power companies get many complaints. This shows their customer service history, but it does not prove that the charge in your case is wrong.",
    nextSteps: [
      {
        title: "Ask for a copy of the TOI and tell your side",
        description: "Keep photos of the meter, receipts from the solar installation and your service ticket numbers.",
      },
      {
        title: "Complain to the ANEEL Ombudsman",
        description: "If the power company does not fix it, file a complaint with ANEEL.",
      },
    ],
    tags: ["power", "solar", "shutoff", "TOI", "meter", "Enel", "electricity"],
  },
  case_rent_double_guarantee: {
    title: "Rental asking for a deposit and a guarantor at the same time",
    anonymizedPersona: "Young couple looking for a home in Perus — illustrative case",
    situation:
      "A made-up real estate agency asked for a cash deposit worth three months of rent and, on top of that, a guarantor who owns a home, in the same rental contract.",
    plainLesson:
      "The Tenancy Law says a rental contract can have only one type of guarantee. If they ask for two at the same time (like a deposit and a guarantor), it is worth reviewing carefully and getting advice before you sign.",
    complaintsNote: null,
    nextSteps: [
      {
        title: "Ask which guarantee will be used",
        description: "Ask for the contract to list only one guarantee (deposit, guarantor, rent insurance or another).",
      },
      {
        title: "Go to the Public Defender if you feel pressured",
        description: "The Public Defender's Office helps with housing problems.",
      },
    ],
    tags: ["rent", "deposit", "guarantor", "guarantee", "real estate agency", "housing"],
  },
  case_blackout_double_billing: {
    title: "Double billing after a neighborhood blackout",
    anonymizedPersona: "Perus shop owner with a small grocery store — illustrative case",
    situation:
      "After days of blackout in the neighborhood, the power bill came with an \"estimated\" usage higher than normal and a second bill for the same month. Food in the fridge went bad while the power was out.",
    plainLesson:
      "A bill with an estimated reading or a repeated bill is worth disputing. Keep old bills to compare, write down ticket numbers and complain first to the power company, then to Procon or ANEEL. If you paid a charge you did not owe, you can ask for double the amount back. You can also ask the power company to pay for losses caused by the blackout.",
    complaintsNote:
      "Blackouts often bring a wave of complaints. This shows customer service history, but it does not prove that your charge is wrong.",
    nextSteps: [
      {
        title: "Dispute the bill and get a ticket number",
        description: "Call the power company, ask for a review and write down the ticket number.",
      },
      {
        title: "File on Consumidor.gov.br",
        description: "If it is not fixed, file a free public complaint.",
      },
    ],
    tags: ["blackout", "power bill", "double billing", "estimated", "power"],
  },
};

export const COMMUNITY_ISSUES_EN: Record<string, CommunityIssueEn> = {
  issue_shutoff_friday: {
    title: "They cut my power on a Friday. Is that allowed?",
    description: "Neighbors say their power was cut on a Friday afternoon because of a late bill.",
    comments: {
      seed_c1: {
        authorLabel: "Neighbor from Vila Perus",
        text: "Under the law and ANEEL's rules, a shutoff for an unpaid bill cannot start on a Friday, Saturday, Sunday, holiday or the day before a holiday. I called the power company, wrote down the ticket number, and they turned it back on the same day.",
      },
      seed_c2: {
        authorLabel: "Resident of Jardim Russo",
        text: "Tip: take a photo of the shutoff notice showing the date. It really helps with the complaint.",
      },
    },
  },
  issue_store_card_minimum: {
    title: "I paid only the minimum on my store card and the debt doubled",
    description: "Questions about revolving credit interest on store cards.",
    comments: {
      seed_c3: {
        authorLabel: "Perus resident",
        text: "I went to Procon (151) and got a payment plan with lower interest. I brought all my bills.",
      },
    },
  },
  issue_rent_guarantee: {
    title: "The agency asked for a deposit AND a guarantor",
    description: "Stories about being asked for two guarantees on the same rental.",
    comments: {
      seed_c4: {
        authorLabel: "Tenant from Recanto dos Humildes",
        text: "I showed the agency article 37 of the Tenancy Law and they agreed to keep only the deposit.",
      },
    },
  },
  issue_artist_contract: {
    title: "Agency wants a 2-year contract with a high fine",
    description: "Local artists sharing what they learned about talent agency contracts.",
    comments: {
      seed_c5: {
        authorLabel: "Musician from the Northwest Zone",
        text: "I did not sign on the spot. I asked to take it home and went to the Public Defender. They explained the fine clause to me and I renegotiated the length of the contract.",
      },
    },
  },
};

const CONSUMER_RELATION_NOTE_EN = "Applies when there is a consumer relationship.";
const CDC_ARTIST_NOTE_EN =
  "Applies when there is a consumer relationship. In contracts between an artist and an agency, whether the Consumer Code applies depends on the case — check with a professional.";
const PENALTY_CLAUSE_NOTE_EN =
  "Only applies if the charge is treated as a fine (penalty clause). A \"minimum target\" may be seen in another way — check with a professional.";

export const LEGAL_RULES_EN: Record<string, LegalRuleEn> = {
  tarifa_social_energia: {
    title: "Power can be free up to 80 kWh for low-income families",
    summary:
      "Families registered in CadÚnico with income of up to half a minimum wage per person can get the Social Tariff: a 100% discount on electricity used up to 80 kWh a month. Anything above 80 kWh is charged normally.",
    applicabilityNote:
      "You need to be in CadÚnico with up-to-date information. Check whether you qualify with the power company or at your neighborhood CRAS.",
  },
  cdc_art_51: {
    title: "Clauses that put the consumer at an unfair disadvantage",
    summary:
      "The Consumer Protection Code says clauses can be challenged if they create unfair duties, put the consumer at a big disadvantage or go against good faith. A clause like that is worth reviewing calmly before you sign.",
    applicabilityNote: CDC_ARTIST_NOTE_EN,
  },
  cdc_art_51_i: {
    title: "Consumer giving up rights",
    summary:
      "The Consumer Protection Code says clauses can be challenged if they remove or reduce the company's responsibility for defects, or if they make the consumer give up rights.",
    applicabilityNote: CDC_ARTIST_NOTE_EN,
  },
  cdc_art_51_x_xiii: {
    title: "The company cannot change the price or the contract on its own",
    summary:
      "The Consumer Protection Code says clauses can be challenged if they let the company change the price on its own, or change what the contract says after it is signed, without the consumer agreeing.",
    applicabilityNote:
      "Applies when there is a consumer relationship. Banks and lenders also follow Central Bank rules about warning you before fees change — check with Procon-SP.",
  },
  cdc_art_51_vii_xi: {
    title: "Forced arbitration and one-sided cancellation",
    summary:
      "The Consumer Protection Code says clauses can be challenged if they force the consumer to settle disputes through arbitration (a private judge), or if they let only the company cancel the contract without giving the consumer the same right.",
    applicabilityNote: CDC_ARTIST_NOTE_EN,
  },
  cdc_art_46_47: {
    title: "Contracts must be clear — and doubts favor the consumer",
    summary:
      "The contract must be written clearly, and the consumer must get the chance to know what it says before signing. When a clause is confusing, it must be read in the way that is best for the consumer.",
    applicabilityNote: CONSUMER_RELATION_NOTE_EN,
  },
  cdc_art_54: {
    title: "Standard-form contracts: readable print and clear highlights for what limits your rights",
    summary:
      "In ready-made (standard-form) contracts, the text must be clear, with letters no smaller than size 12. Clauses that limit the consumer's rights must stand out, so they are easy to see and understand.",
    applicabilityNote: CONSUMER_RELATION_NOTE_EN,
  },
  cdc_art_49: {
    title: "Right to change your mind within 7 days",
    summary:
      "When you sign up outside a store (online, by phone or at home), you can cancel within 7 days from signing or from getting the product or service, and get back what you paid.",
    applicabilityNote: "Only applies to deals made outside the store.",
  },
  cdc_art_52: {
    title: "Right to know the interest and the total cost before taking credit",
    summary:
      "For installment purchases, cards and loans, the company must tell you clearly and up front: the yearly effective interest rate, late interest, extra charges, the number of installments and the total to pay. The late fee cannot be more than 2% of the installment, and if you pay early you get a fair discount on the interest.",
    applicabilityNote:
      "The 2% limit on late fees applies to installment purchases and consumer credit. For other contracts, check with a professional.",
  },
  cdc_art_54b: {
    title: "Credit offers must show the CET and the monthly interest",
    summary:
      "Before taking credit, the consumer must get clear information about the Total Effective Cost (CET), the monthly effective interest rate, the interest and charges if you pay late, the installment amount and the right to pay off the debt early.",
  },
  lei_14690_2023_rotativo: {
    title: "Revolving card interest cannot go above 100% of the debt",
    summary:
      "Since January 2024, the total interest and charges on revolving credit and on credit card bill installment plans cannot go above the original debt. Example: a R$ 500 debt cannot grow past R$ 1,000 from interest and charges alone.",
    applicabilityNote:
      "Applies to credit cards issued by institutions approved by the Central Bank, which includes most store cards linked to lenders.",
  },
  cdc_art_42: {
    title: "Debt collection without threats — and double refunds for wrong charges",
    summary:
      "When collecting a debt, the company cannot embarrass or threaten the consumer. If you pay a charge you did not owe, you have the right to get back double what you overpaid, with adjustment, unless the company made an honest mistake.",
  },
  cdc_art_22: {
    title: "Essential services must be good and continuous",
    summary:
      "Companies that provide public services, like power and water, must offer good, efficient and safe service. For essential services, supply must not stop, and the company is responsible for any damage it causes.",
  },
  lei_8987_art_6: {
    title: "Shutoff for an unpaid bill: only with advance notice and never on weekends",
    summary:
      "A public service can only be cut for an unpaid bill after advance notice. The cut cannot start on a Friday, Saturday, Sunday, holiday or the day before a holiday.",
  },
  lei_14300_2022: {
    title: "Solar power at home is a regulated right",
    summary:
      "The law says consumers can make their own power, for example with solar panels, and connect it to the power company's grid. To do this, you must request access and follow the power company's connection rules.",
  },
  cc_art_423: {
    title: "Standard-form contracts: unclear clauses favor the person who signed",
    summary:
      "In ready-made (standard-form) contracts, where you can only sign and cannot change the clauses, if a clause is unclear or contradicts itself, the reading that is best for the person who signed must win.",
  },
  cc_art_424: {
    title: "Standard-form contracts cannot take away basic rights of the deal",
    summary:
      "In ready-made (standard-form) contracts, the law says clauses have no effect if they make the signer give up, ahead of time, a right that is part of the deal itself.",
    applicabilityNote: "Only applies to standard-form contracts, where you could not negotiate the clauses.",
  },
  cc_art_422: {
    title: "Both sides must act in good faith",
    summary:
      "Anyone who signs a contract must act honestly and in good faith, both when making the deal and for the whole time it lasts.",
  },
  cc_art_157: {
    title: "An unbalanced deal accepted out of need or inexperience",
    summary:
      "When someone, out of urgent need or inexperience, accepts a duty that is clearly out of proportion to what they get back, the law calls this \"lesão\" (unfair advantage). In these cases, a court can review or undo the contract.",
    applicabilityNote:
      "A court must recognize the unfair advantage, and you have 4 years to ask (Civil Code, art. 178). Check with the Public Defender or a lawyer.",
  },
  cc_art_412: {
    title: "The fine cannot be bigger than the main obligation",
    summary:
      "The fine set in the contract (penalty clause) cannot be bigger than the value of the contract's main obligation.",
    applicabilityNote: PENALTY_CLAUSE_NOTE_EN,
  },
  cc_art_413: {
    title: "A contract fine can be lowered when it is too high",
    summary:
      "A judge must lower the contract fine (penalty clause) in a fair way if part of the contract was already done or if the amount is clearly too high.",
    applicabilityNote: PENALTY_CLAUSE_NOTE_EN,
  },
  cc_art_596: {
    title: "Work you do must be paid",
    summary:
      "By law, a service is done in exchange for payment. When the contract does not say how much a service pays, the amount should be set by local custom, the time worked and the quality of the work.",
    applicabilityNote:
      "If there are orders, fixed hours and regular work, it may be a job relationship. In that case, go to the Public Defender or the Labor Court.",
  },
  lei_9610_direitos_autorais: {
    title: "Handing over copyright must be clear and in writing",
    summary:
      "Copyright contracts are read narrowly: only what is written counts. Handing over all rights for good must be done in writing and only covers ways of using the work that already existed when the contract was signed. Moral rights, like having your name linked to your work, cannot be sold or given up.",
  },
  cc_art_20: {
    title: "Using your image for business needs your permission",
    summary:
      "Using a person's image, voice or name for business needs their permission. Without permission, the person can ask for the use to stop and be paid for the harm.",
  },
  lei_inquilinato_art_37: {
    title: "Only one guarantee per rental contract",
    summary:
      "The law lists the possible rental guarantees (cash deposit, guarantor, rent insurance and transfer of investment fund shares) and does not allow asking for more than one of them in the same contract. For example: a deposit and a guarantor at the same time.",
  },
  lei_inquilinato_art_38: {
    title: "A cash deposit is limited to 3 months of rent",
    summary:
      "A cash deposit cannot be more than three months of rent and must be kept in a savings account. The interest it earns belongs to the tenant when the deposit is returned.",
  },
  aneel_ren_1000_corte: {
    title: "Advance notice before a power shutoff",
    summary:
      "ANEEL's rule requires 15 days of written notice before cutting power for an unpaid bill. A shutoff for an unpaid bill can only happen between 8 a.m. and 6 p.m., and never on Fridays, Saturdays, Sundays, holidays or the day before a holiday.",
  },
  aneel_ren_1000_solar: {
    title: "Solar power at home is allowed, but needs the power company's approval",
    summary:
      "Having solar power at home is allowed in Brazil. But connecting the system to the power grid needs a formal request and approval from the power company. When there is a disagreement about the meter reading, there is a set process to tell your side.",
  },
  aneel_ren_1000_toi: {
    title: "Your rights if you are accused of a meter problem",
    summary:
      "When the power company says something is wrong with the meter, the consumer has the right to be there during the inspection, get a copy of the Inspection Report (TOI) and send a written defense before accepting the charge.",
  },
  aneel_ouvidoria_guide: {
    title: "Complaints about the power company",
    summary:
      "First, complain to the power company and write down the ticket number. If the problem is not solved, you can complain for free to ANEEL by calling 167 or on its website.",
  },
  bcb_cartao_rotativo: {
    title: "Revolving card credit has a time limit",
    summary:
      "Debt can only stay in revolving card credit until the due date of the next bill. After that, the bank or lender must offer an installment plan with better terms than revolving credit.",
    applicabilityNote:
      "Starting July 1, 2027, people who leave 3 or more bills in revolving credit within 6 months may have their card limit gradually reduced (BCB Resolution nº 610/2026).",
  },
  procon_sp_guide: {
    title: "Free advice and mediation for consumers",
    summary:
      "Procon-SP gives free advice and helps settle consumer problems, like store cards, charges and essential services (power and water). Phone: 151.",
  },
  consumidor_gov_guide: {
    title: "Online complaints straight to the company",
    summary:
      "A free public website where the consumer files a complaint and the company has up to 10 days to reply. A good first step for wrong charges and problems with cards and services.",
  },
  defensoria_sp_guide: {
    title: "Free legal help",
    summary:
      "The São Paulo Public Defender's Office gives free legal help to people who meet the income rules, in contract, housing and consumer disputes. Phone: 0800 773 4340.",
  },
};

export const LOCAL_RESOURCE_GROUPS_EN: Record<
  keyof Pick<LocalResourcesFile, "officialChannels" | "communityChannels">,
  { groupTitle: string; groupNote: string }
> = {
  officialChannels: {
    groupTitle: "Official Channels (Free)",
    groupNote: "Public offices that give free advice and help with contract, consumer, housing and essential service problems.",
  },
  communityChannels: {
    groupTitle: "Local Community Channels (Neighborhood Info — Not Official)",
    groupNote: "Neighborhood community pages for local news. They are independent community networks, not legal bodies.",
  },
};

export const LOCAL_RESOURCES_EN: Record<string, LocalResourceEn> = {
  defensoria_sp: {
    description:
      "Free legal help for people who meet the income rules. Helps with contracts, housing, rent and consumer problems.",
  },
  procon_sp: {
    description: "Free advice and mediation for consumer problems: store cards, wrong charges, power, water and phone.",
  },
  consumidor_gov: {
    description:
      "A free public website to file a complaint straight with the company, followed up by the National Consumer Office (Senacon).",
  },
  ouvidoria_aneel: {
    description:
      "For complaints about your power company (shutoffs, charges, meter readings, solar power), after you try to solve it with the power company first.",
  },
  banco_central: {
    name: "Banco Central — Complaints about banks and lenders",
    description:
      "For problems with cards, loans and fees from banks and lenders, after you try to solve it with the company and its ombudsman.",
  },
  juizado_especial_civel: {
    description:
      "Cases worth up to 20 minimum wages can be filed without a lawyer (Law 9.099/1995, Art. 9). Above that and up to 40 minimum wages, you need a lawyer — the Public Defender can help.",
  },
  cras_perus: {
    description:
      "Social Assistance Center: support for families, sign-up for social programs (CadÚnico) and referrals. Address and hours through the SP156 city hotline.",
    addressHint: "Perus district — check the current address with the SP156 city hotline",
  },
  subprefeitura_perus: {
    description:
      "São Paulo City Hall office for the area (street upkeep, street lights, city services). Requests through the SP156 city hotline.",
    addressHint: "Perus and Anhanguera area — Northwest Zone of São Paulo",
  },
  amigos_de_perus_facebook: {
    description:
      "Local community group for neighborhood notices, power outages and organizing in Perus. Independent community network, not a legal body.",
  },
  amigos_de_perus_instagram: {
    description:
      "Local community profile with neighborhood notices and news about power and water outages in Perus. Independent community network, not a legal body.",
  },
};

export const AUTHOR_LABELS_EN: Record<string, string> = {
  "Vizinho(a) de Perus": "Perus neighbor",
  "Morador(a) da Zona Noroeste": "Northwest Zone resident",
  "Trabalhador(a) da região": "Local worker",
};

export const ACTION_STEP_TITLES_EN: Record<string, string> = {
  "Peça o CET por escrito": "Ask for the CET in writing",
  "Evite pagar só o mínimo": "Avoid paying only the minimum",
  "Registre uma reclamação online": "File a complaint online",
  "Procure o Procon-SP": "Go to Procon-SP",
  "Não ignore o prazo": "Do not ignore the deadline",
  "Peça a cópia do TOI e apresente defesa": "Ask for a copy of the TOI and tell your side",
  "Se não resolver, reclame na ANEEL": "If it is not solved, complain to ANEEL",
  "Acusação de irregularidade? Busque a Defensoria": "Accused of a meter problem? Go to the Public Defender",
  "Pergunte qual garantia será usada": "Ask which guarantee will be used",
  "Procure a Defensoria Pública": "Go to the Public Defender's Office",
  "Não assine com pressa": "Do not rush to sign",
  "Peça explicação das cláusulas marcadas": "Ask what the marked clauses mean",
  "Procure orientação gratuita": "Get free advice",
  "Confira a empresa antes de pagar": "Check the company before you pay",
};

export const ACTION_STEP_DESCRIPTIONS_EN: Record<string, string> = {
  "Antes de aceitar, peça o Custo Efetivo Total e a tabela de tarifas. É seu direito saber o custo completo.":
    "Before you accept, ask for the Total Effective Cost (CET) and the fee table. You have the right to know the full cost.",
  "Pagar só o mínimo leva a dívida para o rotativo, que tem os juros mais caros. Se já aconteceu, peça um parcelamento.":
    "Paying only the minimum sends the debt into revolving credit, which has the highest interest. If it already happened, ask for an installment plan.",
  "Se houver cobrança que você não reconhece, registre no Consumidor.gov.br. A empresa tem até 10 dias para responder.":
    "If there is a charge you do not recognize, file it on Consumidor.gov.br. The company has up to 10 days to reply.",
  "O Procon orienta e ajuda a negociar de graça.": "Procon gives free advice and helps you negotiate.",
  "Ligue para a distribuidora, explique a situação e anote o número de protocolo de cada atendimento.":
    "Call the power company, explain the situation and write down the ticket number for each call.",
  "Guarde fotos do medidor, notas da instalação solar e todos os protocolos. Você pode acompanhar a perícia.":
    "Keep photos of the meter, receipts from the solar installation and all ticket numbers. You can be there during the inspection.",
  "Com o protocolo da distribuidora em mãos, a Ouvidoria da ANEEL recebe sua reclamação de graça.":
    "With the power company's ticket number in hand, the ANEEL Ombudsman takes your complaint for free.",
  "O Procon ajuda em problemas com luz e água.": "Procon helps with power and water problems.",
  "Se a cobrança for alta ou houver ameaça de processo, a Defensoria pode orientar de graça.":
    "If the charge is high or they threaten to take you to court, the Public Defender can give free advice.",
  "Peça que o contrato indique só uma garantia: caução, fiador, seguro-fiança ou outra.":
    "Ask for the contract to list only one guarantee: deposit, guarantor, rent insurance or another.",
  "Questões de moradia e aluguel são atendidas de graça pela Defensoria.":
    "The Public Defender helps with housing and rent problems for free.",
  "Peça uma cópia e leve o documento para casa. Você tem direito de ler com calma.":
    "Ask for a copy and take the document home. You have the right to read it calmly.",
  "Pergunte, de preferência por escrito, o que cada ponto marcado significa e se pode ser mudado.":
    "Ask, in writing if possible, what each marked point means and whether it can be changed.",
  "A Defensoria Pública atende de graça quem está dentro dos critérios de renda.":
    "The Public Defender's Office gives free help to people who meet the income rules.",
};

const COMPANY_STATUS_DESCRIPTION_PT = /^Na Receita Federal, a empresa aparece como (.+)\. Confirme os dados antes de pagar ou assinar\.$/;

function localizeStepDescription(description: string): string {
  const exact = ACTION_STEP_DESCRIPTIONS_EN[description];
  if (exact) return exact;
  const status = COMPANY_STATUS_DESCRIPTION_PT.exec(description)?.[1];
  if (status) {
    return `At Receita Federal (the federal tax office), the company shows as ${status}. Check its details before you pay or sign.`;
  }
  return description;
}

export function localizeActionStep(step: ActionStep, isEn: boolean): ActionStep {
  if (!isEn) return step;
  return {
    ...step,
    title: ACTION_STEP_TITLES_EN[step.title] ?? step.title,
    description: localizeStepDescription(step.description),
  };
}

export function localizeCaseStudy(study: CaseStudy, isEn: boolean): CaseStudy {
  const en = CASE_STUDIES_EN[study.id];
  if (!isEn || !en) return study;
  return {
    ...study,
    title: en.title,
    anonymizedPersona: en.anonymizedPersona,
    situationPtBr: en.situation,
    plainLessonPtBr: en.plainLesson,
    complaintsNotePtBr: study.complaintsNotePtBr === null ? null : (en.complaintsNote ?? study.complaintsNotePtBr),
    nextSteps: study.nextSteps.map((step, index) => ({ ...step, ...en.nextSteps[index] })),
    tags: en.tags,
  };
}

export function localizeAuthorLabel(label: string, isEn: boolean): string {
  return isEn ? (AUTHOR_LABELS_EN[label] ?? label) : label;
}

export function localizeCommunityIssue(issue: CommunityIssue, isEn: boolean): CommunityIssue {
  if (!isEn) return issue;
  const en = COMMUNITY_ISSUES_EN[issue.id];
  return {
    ...issue,
    title: en?.title ?? issue.title,
    descriptionPtBr: en?.description ?? issue.descriptionPtBr,
    comments: issue.comments.map((comment): CommunityComment => {
      const seed = en?.comments[comment.id];
      return seed
        ? { ...comment, authorLabel: seed.authorLabel, text: seed.text }
        : { ...comment, authorLabel: localizeAuthorLabel(comment.authorLabel, true) };
    }),
  };
}

export function localizeSource<T extends Pick<VerifiedSourceItem, "id" | "title" | "summaryPtBr">>(item: T, isEn: boolean): T {
  const en = LEGAL_RULES_EN[item.id];
  if (!isEn || !en) return item;
  return { ...item, title: en.title, summaryPtBr: en.summary };
}

export function localizeLocalResource(item: LocalResource, isEn: boolean): LocalResource {
  const en = LOCAL_RESOURCES_EN[item.id];
  if (!isEn || !en) return item;
  return {
    ...item,
    name: en.name ?? item.name,
    descriptionPtBr: en.description,
    addressHint: item.addressHint ? (en.addressHint ?? item.addressHint) : undefined,
  };
}

export function localizeResourceGroup(
  key: keyof typeof LOCAL_RESOURCE_GROUPS_EN,
  group: LocalResourceGroup,
  isEn: boolean,
): LocalResourceGroup {
  if (!isEn) return group;
  return {
    ...LOCAL_RESOURCE_GROUPS_EN[key],
    items: group.items.map((item) => localizeLocalResource(item, true)),
  };
}
