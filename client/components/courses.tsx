"use client";
import Link from "next/link";
import { useState } from "react";
import { FileText, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { api, type Course } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export function courseColor(course?: Course) {
  const subject = course?.name.toLowerCase() || "";
  if (/bio|life science|environment|plant|ecology/.test(subject)) return "green";
  if (/astro|physic|space|planet/.test(subject)) return "peach";
  if (/data|program|software|computer|algorithm|machine learning/.test(subject)) return "blue";
  return "violet";
}

export function CourseGrid({ courses }: { courses: Course[] }) {
  const { courseError, refreshCourses } = useAuth();
  if (courseError)
    return (
      <div className="empty">
        Couldn’t load courses.{" "}
        <button className="textLink" onClick={refreshCourses}>
          Retry
        </button>
      </div>
    );
  if (!courses.length) return <div className="empty">No courses found.</div>;
  return (
    <div className="cards">
      {courses.map((course) => (
        <Link
          href={"/classrooms/" + course.id}
          className={"course " + courseColor(course)}
          key={course.id}
        >
          <div className="code">{course.section || "Classroom"}</div>
          <h3>{course.name}</h3>
          <div className="meta">
            <FileText size={15} />
            {course.total_files} {course.total_files === 1 ? "file" : "files"}
          </div>
        </Link>
      ))}
    </div>
  );
}

export function SyncCourses() {
  const { refreshCourses } = useAuth();
  const [busy, setBusy] = useState(false);
  async function sync() {
    setBusy(true);
    try {
      await api.sync();
      const items = await refreshCourses();
      if (items)
        toast.success(
          items.length ? "Courses synced" : "No active Google Classroom courses found.",
        );
    } catch {
      toast.error("Couldn’t sync Classroom. Check Google permissions and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button className="btn primary" onClick={sync} disabled={busy}>
      <RefreshCw size={16} className={busy ? "spin" : ""} />
      {busy ? "Syncing…" : "Sync Classroom"}
    </button>
  );
}
