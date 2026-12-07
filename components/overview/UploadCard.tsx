"use client";

import { useRef, useState } from "react";

const ACCEPT = [".pdf", ".doc", ".docx"];

type Props = {
  /** File name already on file, if any. */
  current: string | null;
  onFile: (name: string) => void;
};

/** Resume drop zone with a file picker. Reports the chosen file's name. */
export default function UploadCard({ current: name, onFile }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");

  const take = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPT.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      setError("Please choose a PDF or Word document.");
      return;
    }
    setError("");
    // Asterisks would be read as bold markers in Gugu's reply.
    onFile(file.name.replace(/\*/g, ""));
  };

  return (
    <div
      className={over ? "card drop over" : "card drop"}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        take(e.dataTransfer.files[0]);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(",")}
        hidden
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <b>{name ?? "Drop your resume here"}</b>
      <small>{name ? "Added" : "PDF or Word document"}</small>
      <button className="opt" onClick={() => inputRef.current?.click()}>
        {name ? "Replace file" : "Choose a file"}
      </button>
      {error && (
        <small className="err" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
