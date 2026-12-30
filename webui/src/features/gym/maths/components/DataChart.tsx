/** "Mon: 12" lines drawn as bars. The text of each line stays the content; the bar is decoration. */
export function DataChart({ lines }: { lines: string[] }) {
  const values = lines.map((line) => Number(line.split(": ")[1]));
  const max = Math.max(...values, 1);
  return (
    <ul className="space-y-1 font-mono text-sm">
      {lines.map((line, i) => (
        <li key={line} className="flex items-center gap-3">
          <span className="w-20 shrink-0">{line}</span>
          <span aria-hidden="true" className="h-3 rounded-sm bg-primary/60" style={{ width: `calc((100% - 5.75rem) * ${Math.max(0, values[i]) / max || 0})` }} />
        </li>
      ))}
    </ul>
  );
}
