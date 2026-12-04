import type { ReactNode } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import { ClerkTokenBridge } from "@/components/providers/ClerkTokenBridge";

const hasClerkPublishableKey = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()
);

export function AuthProvider({ children }: { children: ReactNode }) {
  if (!hasClerkPublishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider>
      <ClerkTokenBridge />
      {children}
    </ClerkProvider>
  );
}
