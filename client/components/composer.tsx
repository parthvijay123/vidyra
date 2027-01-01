"use client";
import { ArrowUp, ChevronDown, LibraryBig, LoaderCircle } from "lucide-react";
import { useAuth } from "@/lib/auth-context";

interface Props {
  value: string;
  setValue: (text: string) => void;
  course: string;
  onCourse: (id: string) => void;
  onAsk: (question: string) => void;
  busy?: boolean;
  locked?: boolean;
}

export function Composer({ value, setValue, course, onCourse, onAsk, busy, locked }: Props) {
  const { courses, user } = useAuth();
  function submit() {
    if (value.trim() && !busy) onAsk(value.trim());
  }
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <textarea
        rows={1}
        aria-label="Ask a question"
        placeholder={
          user ? "Ask a question about your materials…" : "Ask a question about the sample notes…"
        }
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <div className="row">
        <label className="picker">
          <LibraryBig size={16} />
          <span>{courses.find((c) => c.id === course)?.name || "All courses"}</span>
          {!locked && (
            <>
              <ChevronDown size={14} />
              <select
                aria-label="Search within course"
                disabled={busy}
                value={course}
                onChange={(e) => onCourse(e.target.value)}
              >
                <option value="">All courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </>
          )}
        </label>
        <button
          type="submit"
          className="send"
          aria-label="Send question"
          disabled={!value.trim() || busy}
        >
          {busy ? <LoaderCircle size={20} className="spin" /> : <ArrowUp size={21} />}
        </button>
      </div>
    </form>
  );
}
