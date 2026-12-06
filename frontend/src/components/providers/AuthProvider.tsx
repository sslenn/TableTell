import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { ClerkProvider } from "@clerk/nextjs";
import { ClerkTokenBridge } from "@/components/providers/ClerkTokenBridge";
import { getServerClerkPublishableKey } from "@/lib/clerkConfig";

async function RuntimeClerkProvider({ children }: { children: ReactNode }) {
  await connection();
  const publishableKey = getServerClerkPublishableKey();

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
