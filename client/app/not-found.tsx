import Link from "next/link";

export default function NotFound() {
  return (
    <main className="center">
      <h1>Page not found</h1>
      <Link className="btn primary" href="/">
        Back to Vidyra
      </Link>
    </main>
  );
}
