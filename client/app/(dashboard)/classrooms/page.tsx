"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { classroomApi, Classroom } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { BookOpen, RefreshCw, ExternalLink, ArrowRight } from "lucide-react";

export default function ClassroomsPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchClassrooms = async () => {
    try {
      const data = await classroomApi.getCourses();
      setClassrooms(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch classrooms:", error);
      toast.error("Failed to load courses");
      setClassrooms([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const courses = await classroomApi.syncCourses();
      if (Array.isArray(courses)) {
        setClassrooms(courses);
      } else {
        await fetchClassrooms();
      }
      toast.success("Courses synced from Google Classroom");
    } catch (error) {
      console.error("Failed to sync:", error);
      toast.error(error instanceof Error ? error.message : "Sync failed");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div className="mb-8 border-b border-border pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl text-foreground font-normal tracking-tight">
              Classrooms
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {isLoading
                ? "Loading your courses..."
                : classrooms.length === 0
                ? "No courses yet. Click sync to pull from Google Classroom."
                : `${classrooms.length} course${classrooms.length !== 1 ? "s" : ""} synced from Google Classroom.`}
            </p>
          </div>
          <Button
            onClick={handleSync}
            disabled={isSyncing}
            size="sm"
            className="gap-2 text-sm shrink-0"
          >
            {isSyncing ? (
              <Spinner className="w-3.5 h-3.5" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{isSyncing ? "Syncing..." : "Sync courses"}</span>
          </Button>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-24 border border-border bg-card rounded-lg">
          <Spinner className="w-6 h-6 text-primary mb-3" />
          <p className="text-sm text-muted-foreground">Loading courses...</p>
        </div>
      ) : classrooms.length === 0 ? (
        <div className="border border-dashed border-border bg-card/40 p-12 text-center rounded-lg">
          <BookOpen className="w-10 h-10 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h2 className="font-serif text-xl text-foreground font-normal mb-2">
            No courses yet
          </h2>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-6 leading-relaxed">
            Click the button below to pull your active courses from Google Classroom. This requires your Google account to be connected.
          </p>
          <Button
            onClick={handleSync}
            disabled={isSyncing}
            size="sm"
            className="gap-2 text-sm"
          >
            {isSyncing ? (
              <Spinner className="w-3.5 h-3.5" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            Sync from Google Classroom
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classrooms.map((classroom) => (
            <div
              key={classroom.id}
              className="border border-border bg-card p-6 rounded-lg flex flex-col justify-between hover:border-primary/50 transition-colors group"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase ${
                      classroom.sync_status === "completed"
                        ? "bg-emerald-950/40 text-emerald-400 border border-emerald-800/40"
                        : classroom.sync_status === "syncing"
                        ? "bg-amber-950/40 text-amber-400 border border-amber-800/40"
                        : classroom.sync_status === "failed"
                        ? "bg-destructive/20 text-destructive border border-destructive/40"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {classroom.sync_status === "completed"
                      ? "Indexed"
                      : classroom.sync_status === "syncing"
                      ? "Syncing"
                      : classroom.sync_status === "failed"
                      ? "Failed"
                      : "Pending"}
                  </span>
                  {classroom.classroom_id && (
                    <a
                      href={`https://classroom.google.com/c/${classroom.classroom_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted-foreground hover:text-primary transition-colors"
                      title="Open in Google Classroom"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                <h2 className="font-serif text-xl text-foreground font-normal mb-2 leading-snug">
                  {classroom.name}
                </h2>

                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                  {classroom.section || classroom.description || "No description available."}
                </p>

                {(classroom.room || classroom.last_synced) && (
                  <div className="flex flex-wrap items-center gap-3 mb-4 text-xs text-muted-foreground">
                    {classroom.room && <span>Room: {classroom.room}</span>}
                    {classroom.last_synced && (
                      <span>Last synced: {new Date(classroom.last_synced).toLocaleDateString()}</span>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-border">
                <Link
                  href={`/classrooms/${classroom.id}`}
                  className="text-sm text-primary hover:underline flex items-center gap-1"
                >
                  <span>View course</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
