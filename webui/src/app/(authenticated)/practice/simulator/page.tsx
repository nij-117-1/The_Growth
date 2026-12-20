import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSimulatorRuns } from "@/features/practice/simulator/lib/engine";
import { SimulatorPage } from "@/features/practice/simulator/components/SimulatorPage";

export const metadata: Metadata = {
  title: "Virtual Simulator | Practice",
  description: "Practise Kubernetes, Linux, Docker, or any command-line tool on a simulated system. Type commands, read the output, and finish each task.",
};

export default async function SimulatorRoutePage() {
  const result = await listSimulatorRuns();
  return (
    <>
      <SetPageTitle title="Virtual Simulator" />
      <SimulatorPage
        initialRuns={result.ok ? result.data : []}
        initialError={result.ok ? null : result.error}
      />
    </>
  );
}
