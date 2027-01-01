"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";
import { api, csrfToken, RequestError, type User, type Session, type Course } from "./api";
import { sampleCourses, sampleSessions } from "./demo";

function useWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [courses, setCourses] = useState<Course[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [courseError, setCourseError] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const pendingQuestion = useRef("");

  const refreshCourses = useCallback(async () => {
    try {
      const items = await api.courses();
      setCourses(items);
      setCourseError(false);
      return items;
    } catch {
      setCourseError(true);
    }
  }, []);

  const refreshSessions = useCallback(async () => {
    try {
      setSessions(await api.sessions());
      setHistoryError(false);
    } catch {
      setHistoryError(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      let profile = null;
      try {
        if (csrfToken()) profile = await api.me();
      } catch (err) {
        if (active && !(err instanceof RequestError && err.status === 401)) setAuthError(true);
      }
      if (!active) return;
      if (profile) {
        setUser(profile);
        await Promise.all([refreshCourses(), refreshSessions()]);
      } else {
        setCourses(sampleCourses);
        setSessions(sampleSessions);
      }
      if (active) setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, [refreshCourses, refreshSessions]);

  return {
    user,
    loading,
    authError,
    courses,
    courseError,
    refreshCourses,
    sessions,
    historyError,
    refreshSessions,
    setSessions,
    pendingQuestion,
  };
}

const Workspace = createContext<ReturnType<typeof useWorkspace> | null>(null);
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <Workspace.Provider value={useWorkspace()}>{children}</Workspace.Provider>;
}
export function useAuth() {
  const value = useContext(Workspace);
  if (!value) throw new Error("Missing workspace provider");
  return value;
}
