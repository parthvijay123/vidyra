"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, House, LibraryBig, LogOut, MessagesSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export function Brand() {
  return (
    <Link className="brand" href="/">
      <img src="/icon.svg" width="34" height="34" alt="" />
      Vidyra
    </Link>
  );
}

const links = [
  { href: "/", label: "Home", icon: House },
  { href: "/classrooms", label: "Courses", icon: LibraryBig },
  { href: "/chat", label: "Study chat", icon: MessagesSquare },
];

export function Header() {
  const { user } = useAuth();
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await api.logout();
      window.location.replace("/");
    } catch {
      setBusy(false);
      toast.error("Couldn’t sign out. Check your connection and try again.");
    }
  }
  return (
    <header className="bar">
      <div className="wrap nav">
        <Brand />
        <nav>
          {links.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? path === "/" || path === "/dashboard" : path.startsWith(href);
            return (
              <Link key={href} aria-current={active ? "page" : undefined} href={href}>
                <Icon size={17} />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="account">
          {user ? (
            <>
              <span className="username">{user.name || user.email}</span>
              <button className="btn" disabled={busy} onClick={signOut}>
                Sign out <LogOut size={15} />
              </button>
            </>
          ) : (
            <>
              <span className="demo">
                <i />
                Demo mode
              </span>
              <Link className="btn primary" href="/login">
                Sign in <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
