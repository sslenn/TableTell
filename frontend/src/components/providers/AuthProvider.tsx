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
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] text-sm font-medium text-[#475569]">
          Loading TableTell…
        </div>
      }
    >
      <RuntimeClerkProvider>{children}</RuntimeClerkProvider>
    </Suspense>
  );
}
