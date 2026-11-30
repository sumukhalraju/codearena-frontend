"use client";

import dynamic from "next/dynamic";
import type { CodeEditorProps } from "./monaco-pane";

const MonacoPane = dynamic(() => import("./monaco-pane").then((mod) => mod.MonacoPane), {
  ssr: false,
  loading: () => <div className="h-[420px] animate-pulse rounded-md bg-[#1e1e1e]" aria-hidden />,
});

export function CodeEditor(props: CodeEditorProps) {
  return <MonacoPane {...props} />;
}
