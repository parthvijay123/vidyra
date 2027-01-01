export interface User {
  id: string;
  name: string | null;
  email: string;
}

export interface Course {
  id: string;
  name: string;
  section?: string | null;
  classroom_id?: string;
  sync_status?: string;
  total_files: number;
  processed_files: number;
}

export interface Material {
  id: string;
  drive_name: string;
  web_view_link?: string;
  processing_status: "pending" | "processing" | "completed" | "failed";
  note?: string;
}

export interface Citation {
  number: number;
  file_name: string;
  page_number?: number | null;
  text_snippet: string;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
  citations?: Citation[] | null;
}

export function normalizeCitations(content: string) {
  return content.replace(/【(\d+)(?:†[^】\n]*)?】/g, "[$1]");
}

export function cleanExcerpt(text: string) {
  return text
    .replace(/<!--\s*(?:Start|End) of picture text\s*-->/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\uf031/g, "•")
    .trim();
}

// Retrieval returns candidates. Keep the original numbers when the answer cites a subset.
export function answerSources({ content, citations }: Message) {
  if (!citations?.length) return [];
  const numbers = new Set(
    Array.from(normalizeCitations(content).matchAll(/\[(\d+)\]/g), (match) => Number(match[1])),
  );
  const cited = citations.filter((source) => numbers.has(source.number));
  return cited.length ? cited : citations;
}

export interface Session {
  id: string;
  title: string;
  course_id?: string;
  updated_at?: string;
  messages?: Message[];
}

const base = "/api/proxy";
const csrfName = process.env.NEXT_PUBLIC_CSRF_COOKIE_NAME || "vidyra_csrf_token";
const csrfHeader = process.env.NEXT_PUBLIC_CSRF_HEADER_NAME || "X-CSRF-Token";

export function csrfToken() {
  return document.cookie
    .split("; ")
    .find((pair) => pair.startsWith(csrfName + "="))
    ?.slice(csrfName.length + 1);
}

export class RequestError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let refreshing: Promise<Response> | undefined;

async function request(path: string, init: RequestInit = {}, retry = true): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = csrfToken();
  if (token && init.method && init.method !== "GET") headers.set(csrfHeader, token);
  const response = await fetch(base + path, { ...init, headers, cache: "no-store" });
  if (response.status === 401 && token && retry) {
    refreshing ??= fetch(base + "/auth/refresh", {
      method: "POST",
      headers: { [csrfHeader]: token },
    }).finally(() => {
      refreshing = undefined;
    });
    if ((await refreshing).ok) return request(path, init, false);
  }
  if (!response.ok) {
    if (response.status === 401 && path !== "/auth/me") window.location.assign("/login");
    const error = await response.json().catch(() => ({}));
    throw new RequestError(
      typeof error.detail === "string" ? error.detail : "Request failed. Please try again.",
      response.status,
    );
  }
  return response;
}

async function get<T>(path: string): Promise<T> {
  return (await request(path)).json();
}

const post = (path: string, body?: FormData) => request(path, { method: "POST", body });
export const api = {
  me: () => get<User>("/auth/me"),
  logout: () => post("/auth/logout"),
  courses: () => get<Course[]>("/classroom/courses"),
  sync: () => post("/classroom/courses/sync"),
  files: (id: string) => get<Material[]>(`/classroom/courses/${encodeURIComponent(id)}/files`),
  syncFiles: (id: string) => post(`/classroom/courses/${encodeURIComponent(id)}/sync-files`),
  upload: (id: string, file: File) => {
    const body = new FormData();
    body.set("course_id", id);
    body.set("file", file);
    return post("/files/upload", body);
  },
  indexFile: (id: string) => post(`/indexing/file/${id}`),
  indexCourse: (id: string) => post(`/indexing/course/${id}`),
  unindex: (id: string) => request(`/indexing/file/${id}`, { method: "DELETE" }),
  sessions: async () => (await get<{ sessions: Session[] }>("/chat/sessions")).sessions,
  history: async (id: string): Promise<Message[]> => {
    const { messages } = await get<{
      messages: { role: string; content: string; citations?: Citation[] | null }[];
    }>(`/chat/history/${encodeURIComponent(id)}`);
    return messages.map((m) => ({
      role: m.role === "human" ? "user" : "assistant",
      content: m.content,
      citations: m.citations,
    }));
  },
  deleteSession: (id: string) =>
    request(`/chat/session/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export async function ask(
  question: string,
  courseId: string,
  sessionId: string,
  signal: AbortSignal,
  onText: (full: string) => void,
) {
  const response = await request("/chat/query/stream", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      question,
      course_id: courseId || undefined,
      session_id: sessionId || undefined,
    }),
  });
  const id = response.headers.get("X-Session-Id");
  if (!response.body || !id) throw new Error("No chat session received.");
  return { id, message: await readAnswer(response.body, onText) };
}

// A network read can split an event or contain several events. Only consume complete frames.
export async function readAnswer(
  body: ReadableStream<Uint8Array>,
  onText: (full: string) => void,
): Promise<Message> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let content = "";
  let citations: Citation[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop()!;
      for (const frame of frames) {
        if (!frame.startsWith("data:")) continue;
        const data = frame.slice(5).trim();
        if (data === "[DONE]" && content.trim()) return { role: "assistant", content, citations };
        if (data === "[DONE]") throw new Error("No answer received. Please try again.");
        const event = JSON.parse(data);
        if (event.type === "answer") {
          content += event.content;
          onText(content);
        }
        if (event.type === "citations") citations = event.citations;
      }
    }
    throw new Error("The answer was interrupted. Please try again.");
  } finally {
    await reader.cancel().catch(() => {});
  }
}
