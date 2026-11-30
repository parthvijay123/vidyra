"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { authApi } from "@/lib/api";

export default function LoginPage() {
  const handleGoogleLogin = () => {
    authApi.googleLogin();
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6 sm:p-12 font-sans">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border pb-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
        <span className="font-serif text-lg text-foreground">Vidyra</span>
      </header>

      {/* Main */}
      <main className="max-w-sm w-full mx-auto my-12">
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-normal text-foreground tracking-tight">
              Sign in
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Use your Google account to access your courses and study materials.
            </p>
          </div>

          <Button
            type="button"
            className="w-full h-12 bg-foreground text-background hover:bg-foreground/90 gap-3 flex items-center justify-center cursor-pointer"
            onClick={handleGoogleLogin}
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
            <ArrowUpRight className="w-4 h-4 ml-auto" />
          </Button>

          <div className="border border-border bg-card p-4 rounded-lg text-xs text-muted-foreground space-y-1.5">
            <p className="text-foreground font-medium text-sm mb-2">What we ask for</p>
            <ul className="space-y-1 list-disc list-inside">
              <li>Read-only access to your Google Classroom courses</li>
              <li>Read-only access to attached Drive files</li>
              <li>Your name and email address</li>
            </ul>
          </div>

          <div className="text-sm text-muted-foreground flex items-center justify-between pt-2">
            <span>No account yet?</span>
            <Link href="/register" className="text-primary hover:underline">
              Create one →
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border pt-6 text-xs text-muted-foreground">
        <span>© Vidyra</span>
      </footer>
    </div>
  );
}
