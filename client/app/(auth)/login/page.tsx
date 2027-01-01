"use client";
import Link from "next/link";
import { Brand } from "@/components/header";
import { useAuth } from "@/lib/auth-context";

export default function Login() {
  const { user } = useAuth();
  return (
    <main className="center">
      <section className="login">
        <div className="loginBrand">
          <Brand />
        </div>
        <div className="loginBody">
          <h1>{user ? "You’re signed in" : "Your study workspace"}</h1>
          {user ? (
            <p>{user.email}</p>
          ) : (
            <>
              <p>
                Connect Google Classroom to bring in your courses, choose files to index, and ask
                questions about your notes.
              </p>
              <a className="btn primary" href="/api/auth/login">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.48 2.5-2.6 4.3-5.92 4.3a6.56 6.56 0 1 1 0-13.12c1.62 0 3.06.56 4.2 1.65l3.15-3.15A10.57 10.57 0 0 0 12 1a11 11 0 1 0 0 22c6.45 0 10.56-4.54 10.56-10.75Z" />
                </svg>
                Continue with Google
              </a>
            </>
          )}
          <Link className="textLink" href="/">
            {user ? "Open workspace" : "Explore the demo"}
          </Link>
        </div>
      </section>
    </main>
  );
}
