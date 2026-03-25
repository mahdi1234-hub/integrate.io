import { NextRequest, NextResponse } from "next/server";
import { getBaseUrl } from "@/lib/auth";

const BASE_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

export async function GET(req: NextRequest) {
  const scopes = req.nextUrl.searchParams.get("scopes");
  const callbackUrl = req.nextUrl.searchParams.get("callbackUrl") || "/?authSuccess=true";

  if (!scopes) {
    return NextResponse.json({ error: "scopes parameter required" }, { status: 400 });
  }

  const allScopes = [...BASE_SCOPES, ...scopes.split(",")];
  const uniqueScopes = Array.from(new Set(allScopes));

  // Use NextAuth's signIn endpoint with the extra scopes
  // This ensures the OAuth callback is handled by NextAuth properly
  const baseUrl = getBaseUrl();

  const nextAuthParams = new URLSearchParams({
    callbackUrl,
    scope: uniqueScopes.join(" "),
    access_type: "offline",
    prompt: "consent",
  });

  const signInUrl = `${baseUrl}/api/auth/signin/google?${nextAuthParams.toString()}`;
  return NextResponse.redirect(signInUrl);
}
