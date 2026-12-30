import { LoadingState } from "@/features/common/components/states";

export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <LoadingState label="Loading your path and saved feedback…" />
    </div>
  );
}
