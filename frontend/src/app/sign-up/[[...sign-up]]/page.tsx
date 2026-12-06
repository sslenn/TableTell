import type { Metadata } from "next";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";

export const metadata: Metadata = {
  title: "Create Account — TableTell",
  description:
    "Create your TableTell account for local DuckDB analytics and automated data quality.",
};

const hasClerkPublishableKey = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
);

export default function SignUpPage() {
  return (
    <AuthSplitLayout mode="sign-up" hasClerkKey={hasClerkPublishableKey} />
  );
}
