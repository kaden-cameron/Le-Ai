import { NextResponse } from "next/server";
import { validateUpload, UploadError } from "@/lib/upload/validate";
import { extractDocument, sweepStaleTemp } from "@/lib/extract";
import { analyzeText } from "@/lib/analysis/analyze";
import { redact } from "@/lib/analysis/redact";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

/**
 * Anonymous-safe analysis: the file is read into memory, processed, and discarded.
 * Nothing is written to the database or storage here; OCR temp files are deleted in `finally`
 * (see lib/extract). Document contents are never logged.
 */
export async function POST(req: Request) {
  const rl = rateLimit(`analisar:${clientIp(req.headers)}`, Number(process.env.RATE_LIMIT_ANALISES ?? 10), 10 * 60_000);
  if (!rl.ok)
    return NextResponse.json(
      { erro: `Muitas análises seguidas. Tente de novo em ${Math.ceil(rl.retryAfterS / 60)} minuto(s).` },
      { status: 429, headers: { ...NO_STORE, "retry-after": String(rl.retryAfterS) } },
    );
  void sweepStaleTemp().catch(() => {});

  try {
    const form = await req.formData().catch(() => null);
    const file = form?.get("arquivo");
    if (!(file instanceof File)) return NextResponse.json({ erro: "Nenhum arquivo foi enviado." }, { status: 400, headers: NO_STORE });
    const buf = new Uint8Array(await file.arrayBuffer());
    const kind = validateUpload(buf);
    const ex = await extractDocument(buf, kind);
    if (ex.text.replace(/\s/g, "").length < 30)
      return NextResponse.json(
        { erro: "Não conseguimos ler texto suficiente neste arquivo. Se for foto, tente com mais luz, sem sombra e com o papel inteiro na imagem." },
        { status: 422, headers: NO_STORE },
      );
    const analysis = await analyzeText(ex.text, ex.method, { ocrNote: ex.ocrConfidenceNote });
    return NextResponse.json({ analysis, docText: redact(ex.text) }, { headers: NO_STORE });
  } catch (e) {
    if (e instanceof UploadError) return NextResponse.json({ erro: e.userMessage }, { status: 400, headers: NO_STORE });
    console.error("[analisar] erro inesperado:", (e as Error).name);
    return NextResponse.json({ erro: "Algo deu errado ao analisar o documento. Tente novamente em alguns minutos." }, { status: 500, headers: NO_STORE });
  }
}
