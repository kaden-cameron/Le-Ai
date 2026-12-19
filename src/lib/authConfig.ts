/**
 * Sign-in is optional. Clerk only runs when both of its keys are configured;
 * without them the whole app keeps working signed-out and BYOK stays hidden.
 * (`npx clerk@latest init --accountless` writes temporary development keys.)
 */
export function isClerkConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim() && env.CLERK_SECRET_KEY?.trim());
}
