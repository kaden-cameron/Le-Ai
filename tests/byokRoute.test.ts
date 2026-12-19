import { randomBytes } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const clerk = vi.hoisted(() => ({
  userId: null as string | null,
  privateMetadata: {} as Record<string, unknown>,
  updateUserMetadata: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: clerk.userId }),
  clerkClient: async () => ({
    users: {
      getUser: async () => ({ privateMetadata: clerk.privateMetadata, publicMetadata: {}, unsafeMetadata: {} }),
      updateUserMetadata: clerk.updateUserMetadata,
    },
  }),
}));

const { GET, PUT, POST, DELETE } = await import("@/app/api/byok/route");

const USER_KEY = "AIza-user-key-0123456789-LMNO";

function putRequest(body: unknown): Request {
  return new Request("http://localhost/api/byok", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

let userCounter = 0;

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_example");
  vi.stubEnv("CLERK_SECRET_KEY", "sk_test_example");
  vi.stubEnv("BYOK_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
  userCounter++;
  clerk.userId = `user_${userCounter}`;
  clerk.privateMetadata = {};
  clerk.updateUserMetadata.mockReset();
  clerk.updateUserMetadata.mockImplementation(async (_id: string, params: { privateMetadata: Record<string, unknown> }) => {
    for (const [field, value] of Object.entries(params.privateMetadata)) {
      if (value === null) delete clerk.privateMetadata[field];
      else clerk.privateMetadata[field] = value;
    }
    return {};
  });
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ models: [] })));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("/api/byok — availability and auth", () => {
  it("reports BYOK as unavailable without Clerk keys or the encryption secret", async () => {
    vi.stubEnv("BYOK_ENCRYPTION_KEY", "");
    expect(await (await GET()).json()).toMatchObject({ available: false });
    expect((await PUT(putRequest({ apiKey: USER_KEY }))).status).toBe(503);

    vi.stubEnv("BYOK_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
    vi.stubEnv("CLERK_SECRET_KEY", "");
    expect(await (await GET()).json()).toMatchObject({ available: false });
  });

  it("requires sign-in for every write", async () => {
    clerk.userId = null;
    expect(await (await GET()).json()).toEqual({ available: true, signedIn: false, hasKey: false });
    for (const response of [await PUT(putRequest({ apiKey: USER_KEY })), await POST(), await DELETE()]) {
      expect(response.status).toBe(401);
      expect((await response.json()).error.code).toBe("sign_in_required");
    }
    expect(clerk.updateUserMetadata).not.toHaveBeenCalled();
  });
});

describe("/api/byok — saving a key", () => {
  it("rejects malformed input before calling Google", async () => {
    for (const body of ["{oops", { apiKey: "short" }, { apiKey: 123 }, {}, { apiKey: "x".repeat(5000) }]) {
      const response = await PUT(putRequest(body));
      expect(response.status).toBeGreaterThanOrEqual(400);
      expect(response.status).toBeLessThan(500);
    }
    expect(fetch).not.toHaveBeenCalled();
    expect(clerk.updateUserMetadata).not.toHaveBeenCalled();
  });

  it("rejects a key Google refuses, with pt and en messages", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { status: "INVALID_ARGUMENT" } }, { status: 400 })));
    const response = await PUT(putRequest({ apiKey: USER_KEY }));
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("key_rejected");
    expect(body.error.messagePtBr).toMatch(/Google recusou/);
    expect(body.error.messageEn).toMatch(/Google rejected/);
    expect(clerk.updateUserMetadata).not.toHaveBeenCalled();
  });

  it("validates with Google, stores only an encrypted envelope in privateMetadata and answers with the masked key", async () => {
    const response = await PUT(putRequest({ apiKey: `  ${USER_KEY} ` }));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ hasKey: true, maskedKey: "AIza…LMNO", quotaWarning: false });
    expect(JSON.stringify(body)).not.toContain(USER_KEY);

    const [url, init] = vi.mocked(fetch).mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("generativelanguage.googleapis.com/v1beta/models");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe(USER_KEY);

    expect(clerk.updateUserMetadata).toHaveBeenCalledTimes(1);
    const params = clerk.updateUserMetadata.mock.calls[0][1];
    expect(Object.keys(params)).toEqual(["privateMetadata"]);
    expect(JSON.stringify(params)).not.toContain(USER_KEY);
    expect(JSON.stringify(params)).not.toContain(USER_KEY.slice(4, -4));
  });

  it("never returns the full key from GET, and DELETE removes it", async () => {
    await PUT(putRequest({ apiKey: USER_KEY }));
    const status = await (await GET()).json();
    expect(status).toMatchObject({ available: true, signedIn: true, hasKey: true, maskedKey: "AIza…LMNO" });
    expect(JSON.stringify(status)).not.toContain(USER_KEY);

    expect((await DELETE()).status).toBe(200);
    expect(await (await GET()).json()).toMatchObject({ hasKey: false, maskedKey: null });
  });

  it("tests the saved key again on POST", async () => {
    expect((await POST()).status).toBe(404);
    await PUT(putRequest({ apiKey: USER_KEY }));
    expect(await (await POST()).json()).toEqual({ ok: true });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 429 })));
    expect(await (await POST()).json()).toEqual({ ok: false, reason: "quota" });
  });

  it("flags a key saved under a rotated secret as unreadable", async () => {
    await PUT(putRequest({ apiKey: USER_KEY }));
    vi.stubEnv("BYOK_ENCRYPTION_KEY", randomBytes(32).toString("base64"));
    expect(await (await GET()).json()).toMatchObject({ hasKey: true, unreadable: true, maskedKey: null });
  });

  it("rate-limits repeated attempts per user", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await PUT(putRequest({ apiKey: USER_KEY }))).status);
    expect(statuses.slice(0, 10).every((s) => s === 200)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
