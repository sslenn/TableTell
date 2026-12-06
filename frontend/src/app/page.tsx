import { Navbar } from "@/components/home/Navbar";
import { HeroInteractive } from "@/components/home/HeroInteractive";
import { SetupStepsSection } from "@/components/home/SetupStepsSection";
import { CapabilityMarquee } from "@/components/home/CapabilityMarquee";
import { CategoryCalloutSection } from "@/components/home/CategoryCalloutSection";
import { CoreCapabilities } from "@/components/home/CoreCapabilities";
import { GovernanceSection } from "@/components/home/GovernanceSection";
import { UseCasesMarqueeSection } from "@/components/home/UseCasesMarqueeSection";
import { DevWorkflowSection } from "@/components/home/DevWorkflowSection";
import { WorkflowContrast } from "@/components/home/WorkflowContrast";
import { FaqSection } from "@/components/home/FaqSection";
import { TableGridCta } from "@/components/home/TableGridCta";
import { Footer } from "@/components/home/Footer";

export default function HomePage() {
  return (
    <div className="tt-page-theme flex min-h-screen flex-col bg-canvas text-ink">
      <Navbar />

      <main className="flex-1">
        <HeroInteractive />
        <SetupStepsSection />
        <CapabilityMarquee />
        <CategoryCalloutSection />
        <CoreCapabilities />
        <GovernanceSection />
        <UseCasesMarqueeSection />
        <DevWorkflowSection />
        <WorkflowContrast />
        <FaqSection />
        <TableGridCta />
      </main>

      <Footer />
    </div>
  );
}
