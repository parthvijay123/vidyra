"use client";

import Link from "next/link";
import { ChevronRight, MessageSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { courseColor } from "./courses";

function relativeTime(date?: string) {
  if (!date) return "";
  const mins = Math.max(0, Math.floor((Date.now() - Date.parse(date)) / 60000));
  if (mins < 1) return "Just now";
  if (mins < 60) return mins + " min ago";
  if (mins < 1440) return Math.floor(mins / 60) + " hr ago";
  if (mins < 2880) return "Yesterday";
  return new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function Sessions({ all = false }: { all?: boolean }) {
  const { sessions, courses, user, setSessions, historyError, refreshSessions } = useAuth();
  async function remove(id: string) {
    if (!confirm("Delete this conversation? This can’t be undone.")) return;
    try {
      if (user) await api.deleteSession(id);
      setSessions((current) => current.filter((s) => s.id !== id));
    } catch {
      toast.error("Couldn’t delete this chat. Please try again.");
    }
  }
  if (historyError)
    return (
      <div className="empty">
        Couldn’t load chats.{" "}
        <button className="textLink" onClick={refreshSessions}>
          Retry
        </button>
      </div>
    );
  if (!sessions.length)
    return <div className="empty">Ask a question to start your first conversation.</div>;
  return (
    <div className="sessions">
      {(all ? sessions : sessions.slice(0, 3)).map((session) => {
        const course = courses.find((c) => c.id === session.course_id);
        return (
          <div className="session" key={session.id}>
            <Link href={"/chat?session=" + encodeURIComponent(session.id)}>
              <MessageSquare size={17} />
              <span className="title">{session.title || "Study chat"}</span>
              <span className={"subject " + courseColor(course)}>
                <i />
                {course?.name || "All courses"}
              </span>
              <time dateTime={session.updated_at}>{relativeTime(session.updated_at)}</time>
              {!all && <ChevronRight size={16} />}
            </Link>
            {all && (
              <button
                className="iconBtn"
                aria-label={"Delete " + session.title}
                onClick={() => remove(session.id)}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
