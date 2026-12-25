/** The steps and self-check of one task or choice. */
import type { TaskOption } from "../types";

export function TaskDetails({ task }: { task: TaskOption }) {
  return (
    <>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        {task.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      {task.selfCheck ? (
        <p className="text-sm">
          <span className="font-medium">Check yourself: </span>
          {task.selfCheck}
        </p>
      ) : null}
    </>
  );
}
