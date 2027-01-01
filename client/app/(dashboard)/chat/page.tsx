"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { normalizeMath } from "@/lib/math";
import { History, LoaderCircle, Plus, ArrowUpRight } from "lucide-react";
import { Composer } from "@/components/composer";
import { Sessions } from "@/components/sessions";
import { answerSources, api, ask, cleanExcerpt, normalizeCitations, type Message } from "@/lib/api";
import { prompts, sampleAnswer } from "@/lib/demo";
import { useAuth } from "@/lib/auth-context";

function Answer({ message }: { message: Message }) {
  return (
    <article className={message.role}>
      {message.role === "assistant" && (
        <strong>
          <img src="/icon.svg" width="23" alt="" />
          Vidyra
        </strong>
      )}
      {message.role === "user" ? (
        <p>{message.content}</p>
      ) : (
        <div className="answer">
          <Markdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[[rehypeKatex, { trust: false, maxExpand: 500, maxSize: 10 }]]}
            skipHtml
            components={{ img: () => null, a: ({ children }) => <span>{children}</span> }}
          >
            {normalizeMath(normalizeCitations(message.content))}
          </Markdown>
        </div>
      )}
      {answerSources(message).map((c) => (
        <details key={c.number}>
          <summary>
            [{c.number}] {c.file_name}
            {c.page_number != null && " · p. " + c.page_number}
          </summary>
          <p>{cleanExcerpt(c.text_snippet)}</p>
        </details>
      ))}
    </article>
  );
}

function Chat({ session, scope }: { session: string; scope: string }) {
  const { user, sessions, setSessions, pendingQuestion, courses } = useAuth();
  const initial = sessions.find((item) => item.id === session);
  const [course, setCourse] = useState(
    initial?.course_id || (courses.some((c) => c.id === scope) ? scope : ""),
  );
  const [id, setId] = useState(session);
  const [messages, setMessages] = useState<Message[]>(initial?.messages || []);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(!!session && !initial?.messages);
  const [error, setError] = useState("");
  const [stream, setStream] = useState("");
  const controller = useRef<AbortController | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const current = courses.find((c) => c.id === course);

  async function send(text: string) {
    if (controller.current || !text.trim()) return;
    const request = new AbortController();
    controller.current = request;
    setBusy(true);
    setError("");
    setInput("");
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    try {
      const result = user
        ? await ask(text, course, id, request.signal, setStream)
        : { id: id || crypto.randomUUID(), message: sampleAnswer(text, course) };
      if (request.signal.aborted) return;
      const conversation = [...next, result.message];
      setMessages(conversation);
      setId(result.id);
      setSessions((items) => [
        {
          id: result.id,
          title: text,
          course_id: course,
          updated_at: new Date().toISOString(),
          messages: conversation,
        },
        ...items.filter((s) => s.id !== result.id),
      ]);
    } catch (err) {
      if (request.signal.aborted) return;
      setMessages(messages);
      setInput((draft) => draft || text);
      setError(err instanceof Error ? err.message : "Couldn’t get an answer. Please try again.");
    } finally {
      controller.current = null;
      setStream("");
      setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    // Consume a home-page submission once, after mount. Questions stay out of URLs.
    const start = setTimeout(() => {
      if (!session && pendingQuestion.current) {
        const question = pendingQuestion.current;
        pendingQuestion.current = "";
        void send(question);
      }
    }, 0);
    if (loading) {
      if (!user) setError("This demo conversation is no longer available.");
      else
        api
          .history(session)
          .then((items) => {
            if (active) {
              setMessages(items);
              setLoading(false);
            }
          })
          .catch(() => {
            if (active) setError("Couldn’t load this conversation. Try reopening it from history.");
          });
    }
    return () => {
      active = false;
      clearTimeout(start);
      controller.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (messages.length) bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages, stream, busy]);
  const suggestions = user
    ? [
        "Summarize the key concepts in my notes",
        "Create five flashcards from my materials",
        "What topics should I review?",
      ]
    : prompts(course);
  const empty = !messages.length && !loading;
  return (
    <>
      <div className="row heading">
        <h1>Study chat</h1>
        <div className="actions">
          <Link href="/chat?history" className="btn">
            <History size={16} />
            History
          </Link>
          <Link
            className="btn primary"
            href="/chat"
            onClick={() => {
              controller.current?.abort();
              setMessages([]);
              setId("");
              setInput("");
              setError("");
              setCourse("");
              setLoading(false);
            }}
          >
            <Plus size={16} />
            New chat
          </Link>
        </div>
      </div>
      <div className="thread">
        {empty && (
          <div className="intro">
            <img src="/icon.svg" width="44" alt="" />
            <h2>{current?.name || "Ask about your courses"}</h2>
            <p>
              {user
                ? "Ask about indexed files and expand a reference to check the source."
                : "This demo searches sample notes. Sign in to use the AI tutor with your courses."}
            </p>
          </div>
        )}
        {loading && !error && <LoaderCircle className="spin" />}
        {messages.map((m, i) => (
          <Answer key={i} message={m} />
        ))}
        {busy &&
          (stream ? (
            <Answer message={{ role: "assistant", content: stream }} />
          ) : (
            <p role="status">Looking through your materials…</p>
          ))}
        {error && <p role="alert">{error}</p>}
        {!busy && !loading && (empty || (!user && !messages.at(-1)?.citations)) && (
          <div className="suggestions">
            {suggestions
              .filter((q) => !messages.some((m) => m.content === q))
              .slice(0, 3)
              .map((q) => (
                <button key={q} onClick={() => send(q)}>
                  {q}
                  <ArrowUpRight size={16} />
                </button>
              ))}
          </div>
        )}
        <div ref={bottom} style={{ scrollMarginBottom: 170 }} />
        {!loading && (
          <div className="dock">
            <Composer
              value={input}
              setValue={setInput}
              onAsk={send}
              course={course}
              onCourse={setCourse}
              busy={busy}
              locked={!!messages.length}
            />
            <small>
              {user ? (
                "Check important answers against the original files."
              ) : (
                <>
                  Searching sample notes · <Link href="/login">Sign in for live chat</Link>
                </>
              )}
            </small>
          </div>
        )}
      </div>
    </>
  );
}

function ChatRoute() {
  const params = useSearchParams();
  if (params.has("history"))
    return (
      <>
        <div className="row heading">
          <h1>Chat history</h1>
          <Link href="/chat" className="btn primary">
            <Plus size={16} />
            New chat
          </Link>
        </div>
        <Sessions all />
      </>
    );
  const session = params.get("session") || "";
  const scope = params.get("course") || "";
  return <Chat key={session + ":" + scope} session={session} scope={scope} />;
}

export default function ChatPage() {
  return (
    <Suspense>
      <ChatRoute />
    </Suspense>
  );
}
