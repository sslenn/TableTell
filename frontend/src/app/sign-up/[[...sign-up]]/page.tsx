import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { resolveServerClerkPublishableKey } from "@/lib/clerkConfig";

export const metadata: Metadata = {
  title: "Create Account — TableTell",
  description:
    "Create your TableTell account for local DuckDB analytics and automated data quality.",
};

async function RuntimeSignUp() {
  await connection();
  const hasClerkPublishableKey = Boolean(await resolveServerClerkPublishableKey());
  return (
    <AuthSplitLayout mode="sign-up" hasClerkKey={hasClerkPublishableKey} />
  );
}

export default function SignUpPage() {
  return (
    <Suspense fallback={null}>
      <RuntimeSignUp />
    </Suspense>
  );
}
