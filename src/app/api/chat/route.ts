import { NextResponse } from "next/server";
import { z } from "zod";
import { answerQuestion } from "@/lib/chat/answer";
import { clientIp, rateLimit } from "@/lib/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  docText: z.string().min(1).max(200_000),
  docType: z.enum(["aluguel", "financeiro", "desconhecido"]),
  question: z.string().trim().min(2).max(1000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) })).max(20).optional(),
});

/** Stateless: the (already redacted) document text comes from the browser and is not stored here. */
export async function POST(req: Request) {
  const rl = rateLimit(`chat:${clientIp(req.headers)}`, Number(process.env.RATE_LIMIT_CHAT ?? 30), 10 * 60_000);
  if (!rl.ok) return NextResponse.json({ erro: "Muitas perguntas seguidas. Espere alguns minutos e tente de novo." }, { status: 429 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ erro: "Pergunta inválida. Escreva sua dúvida com pelo menos duas letras." }, { status: 400 });
  try {
    const r = await answerQuestion(parsed.data);
    return NextResponse.json(r, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ erro: "Não foi possível responder agora. Tente novamente." }, { status: 500 });
  }
}
