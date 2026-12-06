import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { resolveServerClerkPublishableKey } from "@/lib/clerkConfig";

async function RuntimeWorkspaceShell({ children }: { children: ReactNode }) {
  await connection();
  const clerkEnabled = Boolean(await resolveServerClerkPublishableKey());
  return <WorkspaceShell clerkEnabled={clerkEnabled}>{children}</WorkspaceShell>;
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <Suspense
        fallback={
          <div className="flex min-h-screen w-full items-center justify-center bg-[#F8FAFC] text-sm font-medium text-[#475569]">
            Loading workspace…
          </div>
        }
      >
        <RuntimeWorkspaceShell>{children}</RuntimeWorkspaceShell>
      </Suspense>
    </WorkspaceProvider>
  );
}
