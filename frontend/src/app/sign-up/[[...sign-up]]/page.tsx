import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { TableTellMark, TableTellWordmark } from "@/components/brand/TableTellMark";

const hasClerkPublishableKey = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
);

const CLERK_APPEARANCE = {
  variables: {
    colorPrimary: "#1c1917",
    colorText: "#141210",
    colorTextSecondary: "#57534e",
    colorBackground: "#ffffff",
    colorInputBackground: "#f8f7f4",
    colorInputText: "#141210",
    borderRadius: "0.75rem",
  },
  elements: {
    card: "shadow-sm border border-line",
    formButtonPrimary:
      "bg-accent hover:bg-accent-hover text-white shadow-none focus-visible:ring-2 focus-visible:ring-signal/40",
    footerActionLink: "text-signal-strong hover:text-signal",
  },
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-subtle px-4 py-12 text-ink">
      <Link
        href="/"
        className="mb-8 inline-flex items-center gap-2.5 rounded-md text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
      >
        <TableTellMark size={26} />
        <TableTellWordmark className="text-lg" />
      </Link>

      {hasClerkPublishableKey ? (
        <SignUp
          appearance={CLERK_APPEARANCE}
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/datasets"
        />
      ) : (
        <div className="w-full max-w-md rounded-2xl border border-line bg-canvas p-7 text-center shadow-2xs">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-signal-strong">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">
            Local development mode
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Account registration is disabled because{" "}
            <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
              NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
            </code>{" "}
            is not configured. You can access the workspace directly without
            signing up.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              href="/datasets"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
            >
              <span>Open Data Catalog</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-lg border border-line bg-canvas px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40"
            >
              Back to home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
