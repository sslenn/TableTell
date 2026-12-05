import type { Metadata } from "next";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";

export const metadata: Metadata = {
  title: "Login — TableTell",
  description:
    "Sign in to your TableTell local DuckDB and Parquet analytics workspace.",
};

const hasClerkPublishableKey = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
);

export default function SignInPage() {
  return (
    <AuthSplitLayout mode="sign-in" hasClerkKey={hasClerkPublishableKey} />
  );
}
