"use client";

import Editor from "@monaco-editor/react";
import { useRef } from "react";

export type CodeEditorProps = {
  value: string;
  language: string;
  readOnly: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
};

export function MonacoPane({ value, language, readOnly, onChange, onSubmit }: CodeEditorProps) {
  const onSubmitRef = useRef(onSubmit);
  onSubmitRef.current = onSubmit;
  return (
    <div className="h-[420px] overflow-hidden rounded-md border border-black/10" aria-label="Your solution">
      <Editor
        value={value}
        language={language}
        theme="vs-dark"
        onChange={(next) => onChange(next ?? "")}
        onMount={(editor, monaco) => {
          editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
            onSubmitRef.current();
          });
          editor.focus();
        }}
        options={{
          minimap: { enabled: false },
          fontSize: 16,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
          readOnly,
          scrollBeyondLastLine: false,
          tabSize: 2,
          ariaLabel: "Your solution",
        }}
      />
    </div>
  );
}
