/**
 * Runs the real migration on a throwaway local PostgreSQL (with a small Supabase stand-in)
 * and checks that one user can never read, change or delete another user's data.
 * Requires PostgreSQL binaries (initdb, pg_ctl). Skips if they are missing.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "pg";

function pgBin(name: string): string | null {
  const dirs = [process.env.PG_BIN, ...(existsSync("/usr/lib/postgresql") ? readdirSync("/usr/lib/postgresql").map((v) => `/usr/lib/postgresql/${v}/bin`) : [])].filter(Boolean) as string[];
  for (const d of dirs) if (existsSync(path.join(d, name))) return path.join(d, name);
  return null;
}
const INITDB = pgBin("initdb");
const PGCTL = pgBin("pg_ctl");
const run = INITDB && PGCTL ? describe : describe.skip;

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const PORT = 55432;
let dir = "";
let db: Client;

async function as(user: string | null, sql: string, params: unknown[] = []) {
  await db.query("begin");
  try {
    await db.query(`set local role ${user ? "authenticated" : "anon"}`);
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? ""]);
    const r = await db.query(sql, params);
    await db.query("commit");
    return r;
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}

run("Row Level Security (migration on local PostgreSQL)", () => {
  beforeAll(async () => {
    dir = mkdtempSync(path.join(os.tmpdir(), "lpm-pg-"));
    const opts = { stdio: "ignore" as const, uid: undefined };
    const asPg = process.getuid?.() === 0 ? ["runuser", "-u", "postgres", "--"] : [];
    if (asPg.length) execFileSync("chown", ["-R", "postgres", dir]);
    const exec = (bin: string, args: string[]) => (asPg.length ? execFileSync(asPg[0], [...asPg.slice(1), bin, ...args], opts) : execFileSync(bin, args, opts));
    exec(INITDB!, ["-D", path.join(dir, "data"), "-U", "postgres", "--auth=trust"]);
    exec(PGCTL!, ["-D", path.join(dir, "data"), "-o", `-p ${PORT} -k ${dir} -c listen_addresses=''`, "-w", "start"]);
    db = new Client({ host: dir, port: PORT, user: "postgres", database: "postgres" });
    await db.connect();
    await db.query(readFileSync(path.join(__dirname, "supabase-stub.sql"), "utf8"));
    await db.query(readFileSync(path.join(__dirname, "../../supabase/migrations/20261216000000_init.sql"), "utf8"));
    await db.query("insert into auth.users (id, email) values ($1, 'a@x'), ($2, 'b@x')", [A, B]);
  });

  afterAll(async () => {
    await db?.end().catch(() => {});
    if (dir) {
      const asPg = process.getuid?.() === 0 ? ["runuser", "-u", "postgres", "--"] : [];
      try {
        execFileSync(asPg[0] ?? PGCTL!, [...asPg.slice(1), ...(asPg.length ? [PGCTL!] : []), "-D", path.join(dir, "data"), "-m", "fast", "stop"], { stdio: "ignore" });
      } catch {}
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("user A can save and read their own analysis", async () => {
    await as(A, "insert into public.analyses (title, doc_type, result) values ('Contrato A', 'aluguel', '{}')");
    const r = await as(A, "select title from public.analyses");
    expect(r.rows.map((x) => x.title)).toEqual(["Contrato A"]);
  });

  it("user B cannot see, change or delete A's analysis or messages", async () => {
    const id = (await as(A, "select id from public.analyses")).rows[0].id;
    await as(A, "insert into public.chat_messages (analysis_id, role, content) values ($1, 'user', 'pergunta privada')", [id]);
    expect((await as(B, "select * from public.analyses")).rowCount).toBe(0);
    expect((await as(B, "select * from public.chat_messages")).rowCount).toBe(0);
    expect((await as(B, "update public.analyses set title = 'hack' where id = $1", [id])).rowCount).toBe(0);
    expect((await as(B, "delete from public.analyses where id = $1", [id])).rowCount).toBe(0);
    expect((await as(A, "select title from public.analyses")).rows[0].title).toBe("Contrato A");
  });

  it("B cannot attach messages to A's analysis or insert rows as A", async () => {
    const id = (await as(A, "select id from public.analyses")).rows[0].id;
    await expect(as(B, "insert into public.chat_messages (analysis_id, role, content) values ($1, 'user', 'x')", [id])).rejects.toThrow(/row-level security/);
    await expect(as(B, "insert into public.analyses (user_id, title, doc_type, result) values ($1, 't', 'aluguel', '{}')", [A])).rejects.toThrow(/row-level security/);
  });

  it("anonymous role has no access at all", async () => {
    await expect(as(null, "select * from public.analyses")).rejects.toThrow(/permission denied/);
  });

  it("storage: files are only reachable inside the owner's folder", async () => {
    await as(A, "insert into storage.objects (bucket_id, name) values ('documentos', $1)", [`${A}/contrato.pdf`]);
    await expect(as(A, "insert into storage.objects (bucket_id, name) values ('documentos', $1)", [`${B}/intruso.pdf`])).rejects.toThrow(/row-level security/);
    expect((await as(B, "select * from storage.objects")).rowCount).toBe(0);
    expect((await as(B, "delete from storage.objects")).rowCount).toBe(0);
    expect((await db.query("select public from storage.buckets where id = 'documentos'")).rows[0].public).toBe(false);
  });

  it("owner can delete their data; deleting the account cascades everything", async () => {
    await as(A, "delete from public.chat_messages");
    expect((await as(A, "select * from public.chat_messages")).rowCount).toBe(0);
    await db.query("delete from auth.users where id = $1", [A]);
    expect((await db.query("select count(*)::int as n from public.analyses")).rows[0].n).toBe(0);
  });
});
