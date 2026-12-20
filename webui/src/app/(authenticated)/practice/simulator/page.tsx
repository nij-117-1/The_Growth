import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSimulators } from "@/features/practice/simulator/lib/builder";
import { listSessions } from "@/features/practice/simulator/lib/engine";
import { SimulatorPage } from "@/features/practice/simulator/components/SimulatorPage";

export const metadata: Metadata = {
  title: "Virtual Simulator | Practice",
  description: "Build a simulator for any environment or field, then run sessions in it: type actions, ask questions, and check the goal.",
};

export default async function SimulatorRoutePage() {
  const [simulators, sessions] = await Promise.all([listSimulators(), listSessions()]);
  const error = !simulators.ok ? simulators.error : !sessions.ok ? sessions.error : null;
  return (
    <>
      <SetPageTitle title="Virtual Simulator" />
      <SimulatorPage
        initialSimulators={simulators.ok ? simulators.data : []}
        initialRuns={sessions.ok ? sessions.data : []}
        initialError={error}
      />
    </>
  );
}
