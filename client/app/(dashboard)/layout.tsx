"use client";

import { Header } from "@/components/header";
import { useAuth } from "@/lib/auth-context";
import { LoaderCircle } from "lucide-react";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { loading, authError } = useAuth();
  if (loading)
    return (
      <main className="center" role="status">
        <LoaderCircle className="spin" />
        Opening workspace…
      </main>
    );
  if (authError)
    return (
      <main className="center">
        <h1>Can’t reach your workspace</h1>
        <button className="btn primary" onClick={() => location.reload()}>
          Try again
        </button>
      </main>
    );
  return (
    <>
      <Header />
      <main className="wrap page">{children}</main>
    </>
  );
}
