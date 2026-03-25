/* eslint-disable @typescript-eslint/no-explicit-any */
import { type AuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const BASE_SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
];

// Dynamic base URL: works for both localhost and Vercel deployment
function getBaseUrl(): string {
  // NEXTAUTH_URL takes priority (set in .env or Vercel env vars)
  if (process.env.NEXTAUTH_URL) return process.env.NEXTAUTH_URL;
  // Vercel auto-sets VERCEL_URL
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3000";
}

export const authOptions: AuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        params: {
          scope: BASE_SCOPES.join(" "),
          access_type: "offline",
          prompt: "consent",
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }: any) {
      if (account) {
        // When user re-authenticates with new scopes, merge them
        const existingScopes = token.scope ? token.scope.split(" ") : [];
        const newScopes = account.scope ? account.scope.split(" ") : [];
        const mergedScopes = Array.from(new Set([...existingScopes, ...newScopes]));

        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token || token.refreshToken;
        token.expiresAt = account.expires_at;
        token.scope = mergedScopes.join(" ");
      }
      return token;
    },
    async session({ session, token }: any) {
      session.accessToken = token.accessToken;
      session.scope = token.scope;
      session.expiresAt = token.expiresAt;
      return session;
    },
  },
  pages: {
    signIn: "/",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export { getBaseUrl };
