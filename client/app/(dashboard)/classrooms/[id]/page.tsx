"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  FileText,
  LoaderCircle,
  RefreshCw,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { api, type Material } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { sampleMaterials } from "@/lib/demo";

const labels = {
  completed: "Indexed",
  processing: "Indexing",
  failed: "Failed",
  pending: "Not indexed",
};

export default function CoursePage() {
  const { id } = useParams<{ id: string }>();
  const { user, courses, courseError, refreshCourses } = useAuth();
  const course = courses.find((c) => c.id === id);
  const [files, setFiles] = useState<Material[]>([]);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const picker = useRef<HTMLInputElement>(null);
  const syncing = course?.sync_status === "syncing";
  const ready = files.filter((f) => f.processing_status === "completed").length;
  const pending = files.some((f) => ["pending", "failed"].includes(f.processing_status));

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const materials = user ? await api.files(id) : sampleMaterials(id);
        if (!active) return;
        setFiles(materials);
        setFailure(false);
        if (!user) return;
        const items = await refreshCourses();
        const status = items?.find((c) => c.id === id)?.sync_status;
        if (
          active &&
          (status === "syncing" || materials.some((f) => f.processing_status === "processing"))
        ) {
          timer = setTimeout(load, 3000);
        } else if (active && syncing && status === "completed") {
          // The sync may have finished between the file and course requests.
          const latest = await api.files(id);
          if (active) setFiles(latest);
        }
      } catch {
        if (active) setFailure(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, user, revision, refreshCourses, syncing]);

  async function run(action: () => Promise<Response>, success: string) {
    setBusy(true);
    try {
      await action();
      toast.success(success);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setRevision((v) => v + 1);
      setBusy(false);
    }
  }
  function upload(file?: File) {
    if (!file) return;
    if (!file.size || file.size > 100 * 1024 * 1024)
      return toast.error("Choose a non-empty file up to 100 MB.");
    void run(() => api.upload(id, file), "Uploaded. Index this file to use it in chat.");
  }
  const back = (
    <Link className="textLink" href="/classrooms">
      <ArrowLeft size={16} />
      All courses
    </Link>
  );
  if (!course)
    return (
      <>
        {back}
        <div className="empty">
          {courseError ? (
            <>
              Couldn’t load this course.{" "}
              <button className="textLink" onClick={refreshCourses}>
                Retry
              </button>
            </>
          ) : (
            "Course not found."
          )}
        </div>
      </>
    );
  return (
    <>
      {back}
      <div className="row heading">
        <h1>{course.name}</h1>
        <Link className="btn primary" href={"/chat?course=" + encodeURIComponent(id)}>
          Ask about this course <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="actions">
        {user ? (
          <>
            <button
              className="btn"
              disabled={busy || syncing}
              onClick={() => run(() => api.syncFiles(id), "Sync started")}
            >
              <RefreshCw size={15} className={syncing ? "spin" : ""} />
              {syncing ? "Syncing…" : "Sync files"}
            </button>
            <input
              type="file"
              hidden
              ref={picker}
              accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.gif,.bmp,.webp,.tiff"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button className="btn" disabled={busy} onClick={() => picker.current?.click()}>
              <Upload size={16} />
              Upload file
            </button>
            {pending && (
              <button
                className="btn"
                disabled={busy || syncing}
                onClick={() => run(() => api.indexCourse(id), "Index request sent")}
              >
                Index remaining
              </button>
            )}
            <a
              className="textLink"
              target="_blank"
              rel="noreferrer"
              href={
                "https://classroom.google.com/c/" +
                btoa(course.classroom_id || "").replace(/=+$/, "")
              }
            >
              Google Classroom <ExternalLink size={14} />
            </a>
          </>
        ) : (
          <p>
            Open a sample note to read it.{" "}
            <Link className="textLink" href="/login">
              Sign in to add your own files
            </Link>
          </p>
        )}
      </div>
      {busy && <p role="status">Working…</p>}
      {user && pending && <p className="hint">Index a file to make it searchable in study chat.</p>}
      {course.sync_status === "failed" && (
        <p role="alert">Sync failed. Check your Google permissions and try again.</p>
      )}
      <div className="row heading">
        <h2>Materials</h2>
        <span>
          {ready} of {files.length} indexed
        </span>
      </div>
      {loading ? (
        <LoaderCircle className="spin" />
      ) : failure ? (
        <div className="empty">
          Couldn’t load files.{" "}
          <button className="textLink" onClick={() => setRevision((v) => v + 1)}>
            Retry
          </button>
        </div>
      ) : !files.length ? (
        <div className="empty">
          {syncing
            ? "Looking for files…"
            : "Sync Classroom files or upload a file. Index files to make them searchable in chat."}
        </div>
      ) : (
        <div className="materials">
          {files.map((file) => {
            const state = file.processing_status;
            const name = (
              <>
                <FileText size={17} />
                {file.drive_name}
              </>
            );
            return (
              <div className="material" key={file.id}>
                {file.note ? (
                  <details>
                    <summary>{name}</summary>
                    <p>{file.note}</p>
                  </details>
                ) : file.web_view_link?.startsWith("https://") ? (
                  <a href={file.web_view_link} target="_blank" rel="noreferrer">
                    {name}
                    <ExternalLink size={14} />
                  </a>
                ) : (
                  <span>{name}</span>
                )}
                <small className={state}>{labels[state]}</small>
                {user &&
                  (state === "processing" ? (
                    <LoaderCircle size={18} className="spin" />
                  ) : state === "completed" ? (
                    <button
                      disabled={busy}
                      className="textLink"
                      onClick={() => {
                        if (
                          confirm(
                            "Remove this file from chat search? The file will stay in your course.",
                          )
                        )
                          void run(() => api.unindex(file.id), "Removed from search");
                      }}
                    >
                      Remove from index
                    </button>
                  ) : (
                    <button
                      disabled={busy}
                      className="textLink"
                      onClick={() => run(() => api.indexFile(file.id), "Indexing started")}
                    >
                      {state === "failed" ? "Retry" : "Index"}
                    </button>
                  ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
