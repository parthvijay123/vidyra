"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useAuth } from "@/lib/auth-context";

function Callback() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const error = useSearchParams().get("error");
  useEffect(() => {
    if (!error && user) router.replace("/");
  }, [error, user, router]);
  if (!error && (loading || user)) return <p role="status">Opening your workspace…</p>;
  return (
    <>
      <h1>Sign-in didn’t finish</h1>
      <p>
        {error === "access_denied"
          ? "Google sign-in was canceled."
          : "Check that the server is running and try signing in again."}
      </p>
      <Link className="btn primary" href="/login">
        Back to sign in
      </Link>
      <Link className="textLink" href="/">
        Explore the demo
      </Link>
    </>
  );
}
export default function CallbackPage() {
  return (
    <main className="center">
      <Suspense>
        <Callback />
      </Suspense>
    </main>
  );
}
