"""Rebuild src/data/bcb_complaints.json from a Banco Central complaint ranking file.

Usage: python scripts/build_bcb_complaints.py ranking.tsv src/data/bcb_complaints.json
Download: https://www3.bcb.gov.br/rdrweb/rest/ext/ranking/arquivo?ano=2026&periodicidade=TRIMESTRAL&periodo=3&tipo=Bancos+e+financeiras
When using a new quarter, also update snapshotPeriod, periodEndDate and downloadUrl below.
"""
import csv, json, re, sys
src, dst = sys.argv[1], sys.argv[2]
# BCB ranking name -> (display name, segment, match tokens [pre-normalized])
CURATED = {
 "NU PAGAMENTOS": ("Nubank (Nu Pagamentos)", "Banco digital / Cartão de crédito", ["nubank", "nu pagamentos", "nu financeira"]),
 "ITAU": ("Itaú Unibanco", "Banco / Cartão de crédito", ["itau", "itau unibanco", "itaucard"]),
 "BRADESCO": ("Bradesco (inclui Bradescard, cartão C&A)", "Banco / Cartão de crédito", ["bradesco", "banco bradesco", "bradescard", "c&a"]),
 "SANTANDER": ("Santander", "Banco / Cartão de crédito", ["santander", "banco santander"]),
 "CAIXA ECONÔMICA FEDERAL": ("Caixa Econômica Federal", "Banco público / Habitação", ["caixa economica", "caixa economica federal"]),
 "BB": ("Banco do Brasil", "Banco público / Cartão de crédito", ["banco do brasil"]),
 "REALIZE SCFI": ("Realize Crédito (Cartão Renner)", "Cartão de loja / Financeira", ["realize", "realize credito", "renner"]),
 "MIDWAY S.A. - SCFI": ("Midway Financeira (Cartão Riachuelo)", "Cartão de loja / Financeira", ["midway", "riachuelo"]),
 "PEFISA S.A.": ("Pefisa (Cartão Pernambucanas)", "Cartão de loja / Financeira", ["pefisa", "pernambucanas"]),
 "BCO CSF S.A.": ("Banco CSF (Cartão Carrefour)", "Cartão de loja / Financeira", ["carrefour", "banco csf", "bco csf", "atacadao"]),
 "CASAS BAHIA PAY IP": ("Casas Bahia Pay", "Cartão de loja / Pagamentos", ["casas bahia", "casas bahia pay"]),
 "MAGALUPAY IP": ("MagaluPay", "Conta digital de varejo", ["magalupay"]),
 "QUERO-QUERO VERDECARD IP": ("Quero-Quero Verdecard", "Cartão de loja / Pagamentos", ["verdecard", "quero quero"]),
 "CREFISA S.A. CFI": ("Crefisa", "Empréstimo pessoal / Financeira", ["crefisa"]),
 "BTG PACTUAL/BANCO PAN": ("Banco Pan (BTG Pactual)", "Banco / Crédito consignado", ["banco pan", "pan s.a", "btg pactual"]),
 "BMG": ("Banco BMG", "Banco / Crédito consignado", ["banco bmg", "bmg"]),
 "AGIBANK": ("Agibank", "Banco / Crédito consignado", ["agibank"]),
 "FACTA S.A. CFI": ("Facta Financeira", "Crédito consignado / Financeira", ["facta financeira", "facta s.a"]),
 "CREDSYSTEM IP": ("Credsystem", "Cartão de loja / Pagamentos", ["credsystem"]),
 "PICPAY": ("PicPay", "Banco digital / Pagamentos", ["picpay"]),
 "MERCADO PAGO IP": ("Mercado Pago", "Banco digital / Pagamentos", ["mercado pago"]),
 "INTER": ("Banco Inter", "Banco digital", ["banco inter"]),
 "BANCO C6": ("C6 Bank", "Banco digital", ["c6 bank", "banco c6"]),
 "PAGSEGURO": ("PagBank (PagSeguro)", "Banco digital / Pagamentos", ["pagseguro", "pagbank"]),
 "NEON PAGAMENTOS IP": ("Neon", "Banco digital", ["neon pagamentos", "banco neon"]),
 "PORTO SEGURO": ("Porto Seguro (Porto Bank)", "Cartão de crédito / Financeira", ["porto seguro", "porto bank"]),
 "VOTORANTIM": ("Banco BV (Votorantim)", "Banco / Financiamento", ["banco bv", "banco votorantim", "bv financeira"]),
 "SAFRA": ("Banco Safra", "Banco", ["banco safra"]),
 "MERCANTIL DO BRASIL": ("Banco Mercantil do Brasil", "Banco / Crédito consignado", ["mercantil do brasil", "banco mercantil"]),
 "BANCO SICOOB": ("Sicoob", "Cooperativa de crédito", ["sicoob"]),
 "BANRISUL": ("Banrisul", "Banco público estadual", ["banrisul"]),
 "BRB": ("BRB — Banco de Brasília", "Banco público estadual", ["brb", "banco de brasilia"]),
}
def num(s):
    s = (s or "").strip()
    return None if not s else float(s.replace(".", "").replace(",", "."))
rows = list(csv.DictReader(open(src, encoding="utf-8-sig"), delimiter="\t"))
def get(r, prefix):
    return next(v for k, v in r.items() if k and k.startswith(prefix))
by_name = {re.sub(r"\s*\(conglomerado\)\s*$", "", get(r, "Instituição").strip()): r for r in rows}
missing = [k for k in CURATED if k not in by_name]
assert not missing, missing
entries = []
for bcb_name, (display, segment, tokens) in CURATED.items():
    r = by_name[bcb_name]
    entries.append({
        "companyName": display,
        "bcbInstitutionName": get(r, "Instituição").strip(),
        "matchTokens": tokens,
        "segment": segment,
        "totalComplaintsAnswered": int(num(get(r, "Quantidade total de reclamações respondidas"))),
        "validComplaints": int(num(get(r, "Quantidade de reclamações procedentes"))),
        "complaintIndexPerMillionClients": num(get(r, "Índice")),
        "totalClients": int(num(get(r, "Quantidade total de clientes"))),
    })
out = {
  "sourceName": "Banco Central do Brasil — Ranking de Reclamações",
  "sourceUrl": "https://dadosabertos.bcb.gov.br/dataset/ranking-de-instituicoes-por-indice-de-reclamacoes",
  "downloadUrl": "https://www3.bcb.gov.br/rdrweb/rest/ext/ranking/arquivo?ano=2026&periodicidade=TRIMESTRAL&periodo=3&tipo=Bancos+e+financeiras",
  "snapshotPeriod": "Ranking de Reclamações do Banco Central (3º trimestre de 2026)",
  "periodEndDate": "2026-09-30",
  "dataQuality": "official_extract",
  "methodologyNote": "Extraído sem alterações do Ranking de Reclamações do Banco Central (3º trimestre de 2026). 'Reclamações procedentes' são as que o Banco Central considerou fundamentadas. O índice é o número de reclamações procedentes por 1 milhão de clientes; o Banco Central só publica o índice para parte das instituições.",
  "legalDisclaimer": "Reclamações indicam o histórico de atendimento de uma empresa, mas não provam que uma cláusula ou cobrança seja ilegal.",
  "entries": entries,
}
json.dump(out, open(dst, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print(len(entries), "entries")
