"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { classroomApi, Classroom } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "sonner";
import { Plus, MessageSquare, FileText, ArrowRight, ExternalLink, BookOpen } from "lucide-react";

export default function DashboardPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (isAuthenticated) {
          const classroomsData = await classroomApi.getCourses();
          setClassrooms(Array.isArray(classroomsData) ? classroomsData : []);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
        if (isAuthenticated) {
          toast.error("Could not load your classrooms");
        }
      } finally {
        setIsLoading(false);
      }
    };

    if (!authLoading) {
      fetchData();
    }
  }, [isAuthenticated, authLoading]);

  const quickLinks = [
    {
      title: "Classrooms",
      description: "Browse and manage your synced Google Classroom courses.",
      href: "/classrooms",
      action: "Go to classrooms",
      icon: BookOpen,
    },
    {
      title: "Files",
      description: "View indexed lecture files, PDFs, and slide decks.",
      href: "/classrooms",
      action: "Browse files",
      icon: FileText,
    },
    {
      title: "Chat",
      description: "Ask questions about your course materials and get cited answers.",
      href: "/chat",
      action: "Open chat",
      icon: MessageSquare,
    },
  ];

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div className="mb-8 border-b border-border pb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl md:text-4xl text-foreground font-normal tracking-tight">
              Welcome back, {user?.name?.split(" ")[0] || "there"}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {classrooms.length > 0
                ? `You have ${classrooms.length} course${classrooms.length !== 1 ? "s" : ""} synced.`
                : "Sync your first Google Classroom to get started."}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/classrooms">
              <Button size="sm" className="gap-2 text-sm">
                <Plus className="w-4 h-4" />
                Sync classroom
              </Button>
            </Link>
            <Link href="/chat">
              <Button size="sm" variant="outline" className="gap-2 text-sm">
                <MessageSquare className="w-4 h-4" />
                Open chat
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="border border-border bg-card p-5 rounded-lg">
          <p className="text-xs text-muted-foreground mb-1">Courses synced</p>
          <p className="text-3xl font-serif font-normal text-foreground">
            {isLoading ? "—" : classrooms.length}
          </p>
        </div>
        <div className="border border-border bg-card p-5 rounded-lg">
          <p className="text-xs text-muted-foreground mb-1">Indexed courses</p>
          <p className="text-3xl font-serif font-normal text-foreground">
            {isLoading ? "—" : classrooms.filter((c) => c.sync_status === "completed").length}
          </p>
        </div>
        <div className="border border-border bg-card p-5 rounded-lg">
          <p className="text-xs text-muted-foreground mb-1">Ready to query</p>
          <p className="text-3xl font-serif font-normal text-foreground">
            {isLoading ? "—" : classrooms.filter((c) => c.sync_status === "completed").length > 0 ? "Yes" : "No"}
          </p>
        </div>
      </div>

      {/* Recent classrooms */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-4 border-b border-border pb-3">
          <h2 className="font-serif text-xl font-normal text-foreground">Your courses</h2>
          <Link href="/classrooms">
            <Button variant="ghost" size="sm" className="text-sm gap-1.5">
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16 border border-border bg-card rounded-lg">
            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Spinner className="w-4 h-4 text-primary" />
              <span>Loading courses...</span>
            </div>
          </div>
        ) : classrooms.length === 0 ? (
          <div className="border border-dashed border-border bg-card/40 p-10 text-center rounded-lg">
            <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-60" />
            <h3 className="font-serif text-lg text-foreground font-normal mb-1">
              No courses yet
            </h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-5">
              Connect your Google Classroom account to import course materials and start studying with citations.
            </p>
            <Link href="/classrooms">
              <Button size="sm" className="gap-2 text-sm">
                <Plus className="w-4 h-4" />
                Sync your first course
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {classrooms.slice(0, 3).map((classroom) => (
              <div
                key={classroom.id}
                className="border border-border bg-card p-5 rounded-lg flex flex-col justify-between hover:border-primary/50 transition-colors group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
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
                        ? "Indexing"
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
                  <h3 className="font-serif text-lg text-foreground font-normal line-clamp-1 mb-1">
                    {classroom.name}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 mb-4 leading-relaxed">
                    {classroom.section || classroom.description || "No description available."}
                  </p>
                </div>

                <Link
                  href={`/classrooms/${classroom.id}`}
                  className="text-sm text-primary hover:underline flex items-center gap-1"
                >
                  <span>Open</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick links */}
      <div>
        <div className="mb-4 border-b border-border pb-3">
          <h2 className="font-serif text-xl font-normal text-foreground">Quick access</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link key={link.href + link.title} href={link.href} className="group">
                <div className="border border-border bg-card p-5 rounded-lg h-full flex flex-col justify-between hover:border-primary/50 transition-colors">
                  <div>
                    <Icon className="w-5 h-5 text-muted-foreground mb-3" />
                    <h3 className="font-medium text-foreground mb-2">{link.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                      {link.description}
                    </p>
                  </div>
                  <div className="text-sm text-primary flex items-center gap-1 group-hover:underline">
                    <span>{link.action}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
