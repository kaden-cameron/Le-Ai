import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

/**
 * Deletes the logged-in user's account: their stored files, then the auth user
 * (which cascades to analyses and chat messages). Needs SUPABASE_SERVICE_ROLE_KEY (server only).
 */
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return NextResponse.json({ erro: "Exclusão de conta indisponível neste servidor." }, { status: 503 });
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return NextResponse.json({ erro: "Faça login novamente." }, { status: 401 });

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ erro: "Sessão inválida. Faça login novamente." }, { status: 401 });
  const uid = data.user.id;

  // Remove every stored file in the user's folder (paged).
  for (;;) {
    const { data: files } = await admin.storage.from("documentos").list(uid, { limit: 100 });
    if (!files?.length) break;
    await admin.storage.from("documentos").remove(files.map((f) => `${uid}/${f.name}`));
    if (files.length < 100) break;
  }
  const del = await admin.auth.admin.deleteUser(uid);
  if (del.error) return NextResponse.json({ erro: "Não foi possível excluir a conta. Tente novamente." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
