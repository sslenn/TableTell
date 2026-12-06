import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { resolveServerClerkPublishableKey } from "@/lib/clerkConfig";

export const metadata: Metadata = {
  title: "Login — TableTell",
  description:
    "Sign in to your TableTell local DuckDB and Parquet analytics workspace.",
};

async function RuntimeSignIn() {
  await connection();
  const hasClerkPublishableKey = Boolean(await resolveServerClerkPublishableKey());
  return (
    <AuthSplitLayout mode="sign-in" hasClerkKey={hasClerkPublishableKey} />
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <RuntimeSignIn />
    </Suspense>
  );
}
