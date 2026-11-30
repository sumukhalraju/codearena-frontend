export function CodeView({ code, label }: { code: string; label: string }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#5c574e]">{label}</p>
      <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-[#1c1915] p-3 font-mono text-sm text-paper">{code}</pre>
    </div>
  );
}
