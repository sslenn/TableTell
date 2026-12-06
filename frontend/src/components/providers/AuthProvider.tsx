import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { ClerkProvider } from "@clerk/nextjs";
import { ClerkTokenBridge } from "@/components/providers/ClerkTokenBridge";
import { resolveServerClerkPublishableKey } from "@/lib/clerkConfig";

async function RuntimeClerkProvider({ children }: { children: ReactNode }) {
  await connection();
  const publishableKey = await resolveServerClerkPublishableKey();

  if (!publishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
    >
      <ClerkTokenBridge />
      {children}
    </ClerkProvider>
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<>{children}</>}>
      <RuntimeClerkProvider>{children}</RuntimeClerkProvider>
    </Suspense>
  );
}
