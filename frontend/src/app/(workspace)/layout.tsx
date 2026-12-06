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
      <Suspense fallback={<WorkspaceShell clerkEnabled={false}>{children}</WorkspaceShell>}>
        <RuntimeWorkspaceShell>{children}</RuntimeWorkspaceShell>
      </Suspense>
    </WorkspaceProvider>
  );
}
