import { TasksWorkspace } from "@/features/tools/tasks/components/TasksWorkspace";

/** Tasks area: a sidebar with views, projects, labels, and the tools that live here. */
export default function TasksLayout({ children }: { children: React.ReactNode }) {
  return <TasksWorkspace>{children}</TasksWorkspace>;
}
