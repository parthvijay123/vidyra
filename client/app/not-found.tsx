import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6 sm:p-12 lg:p-20 font-sans">
      <header className="border-b border-border pb-6">
        <Link href="/" className="font-serif text-xl text-foreground hover:text-primary transition-colors">
          Vidyra
        </Link>
      </header>

      <div className="max-w-2xl my-auto py-16">
        <p className="text-sm text-muted-foreground mb-4">404 — Page not found</p>
        <h1 className="text-4xl sm:text-6xl font-serif font-normal tracking-tight text-foreground mb-6 leading-tight">
          This page doesn&apos;t exist.
        </h1>
        <p className="text-lg text-muted-foreground font-sans max-w-xl leading-relaxed mb-8">
          The URL you visited doesn&apos;t match any page in this app. Head back to the dashboard or start from the homepage.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/dashboard">
            <Button className="h-11 px-6 bg-primary text-primary-foreground hover:bg-primary/90">
              Go to dashboard
            </Button>
          </Link>
          <Link href="/">
            <Button variant="outline" className="h-11 px-6 border-border">
              Homepage
            </Button>
          </Link>
        </div>
      </div>

      <footer className="border-t border-border pt-6 text-xs text-muted-foreground">
        <span>© Vidyra</span>
      </footer>
    </main>
  );
}
