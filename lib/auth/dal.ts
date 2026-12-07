import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasEnvVars } from "@/lib/utils";

export interface AuthUser {
  id: string;
  email: string | null;
  role: string | null;
}

/**
 * Reads and cryptographically verifies the current Supabase session JWT claims
 * on the server without redirecting. Memoized per React render pass.
 *
 * Callers in Server Components must sit inside a `<Suspense>` boundary because
 * reading request cookies is dynamic under `cacheComponents: true`.
 */
export const getOptionalUser = cache(async (): Promise<AuthUser | null> => {
  if (!hasEnvVars) {
    return null;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    return null;
  }

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
    role: typeof data.claims.role === "string" ? data.claims.role : null,
  };
});

/**
 * Enforces an authenticated session inside Server Components and Server Actions.
 * Redirects to `/auth/login` if no valid session is present.
 *
 * This acts as the primary server-side authorization gate alongside Postgres RLS,
 * rather than relying solely on `proxy.ts`.
 */
export const requireUser = cache(async (): Promise<AuthUser> => {
  const user = await getOptionalUser();

  if (!user) {
    redirect("/auth/login");
  }

  return user;
});

/**
 * Verifies the authenticated user for API Route Handlers without throwing an
 * HTML redirect, allowing handlers to return HTTP 401 JSON responses.
 */
export async function verifyApiUser(): Promise<AuthUser | null> {
  return getOptionalUser();
}
