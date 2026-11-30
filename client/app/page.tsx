"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ArrowUpRight, Check, FileText, RotateCcw } from "lucide-react";

interface Citation {
  id: number;
  file: string;
  location: string;
  excerpt: string;
}

interface DemoCourse {
  id: string;
  code: string;
  name: string;
  files: string[];
  questions: {
    prompt: string;
    answer: string;
    citations: Citation[];
  }[];
}

const DEMO_COURSES: DemoCourse[] = [
  {
    id: "cs301",
    code: "CS 301",
    name: "Algorithms & Data Structures",
    files: ["Lecture_06_Dynamic_Programming.pdf", "Midterm_Review_Notes.pdf"],
    questions: [
      {
        prompt: "When should I use Dijkstra's algorithm vs Bellman-Ford?",
        answer:
          "Use Dijkstra's algorithm when all edge weights are non-negative, as its greedy priority-queue approach runs in O((V + E) log V) time [1]. Switch to Bellman-Ford if the graph contains negative edge weights or if you need to detect negative-weight cycles, which it handles in O(V · E) time [2].",
        citations: [
          {
            id: 1,
            file: "Lecture_06_Dynamic_Programming.pdf",
            location: "Slide 18 · Shortest Paths",
            excerpt:
              "Dijkstra's greedy relaxation invariant only holds when w(u, v) >= 0 for every edge. With a binary heap, complexity is O((V + E) log V).",
          },
          {
            id: 2,
            file: "Midterm_Review_Notes.pdf",
            location: "Page 7 · Graph Algorithms",
            excerpt:
              "Bellman-Ford relaxes all E edges V - 1 times. An extra V-th pass that still reduces any distance estimate proves a negative cycle is reachable.",
          },
        ],
      },
      {
        prompt: "What is the recurrence for 0/1 Knapsack?",
        answer:
          "For item i with weight w_i and value v_i and remaining capacity W, dp[i][W] = max(dp[i-1][W], v_i + dp[i-1][W - w_i]) when w_i <= W; otherwise dp[i][W] = dp[i-1][W] [1].",
        citations: [
          {
            id: 1,
            file: "Lecture_06_Dynamic_Programming.pdf",
            location: "Slide 31 · 0/1 Knapsack",
            excerpt:
              "State definition: dp[i][w] = maximum value using a subset of the first i items within weight limit w. Base case: dp[0][w] = 0.",
          },
        ],
      },
    ],
  },
  {
    id: "econ201",
    code: "ECON 201",
    name: "Intermediate Macroeconomics",
    files: ["Week_04_IS_LM_Model.pdf", "Problem_Set_3_Solutions.pdf"],
    questions: [
      {
        prompt: "How does an expansionary monetary policy affect the LM curve?",
        answer:
          "An increase in the real money supply shifts the LM curve downward and to the right [1]. At any given level of output, the equilibrium interest rate falls, which stimulates investment and raises aggregate output along the IS curve [2].",
        citations: [
          {
            id: 1,
            file: "Week_04_IS_LM_Model.pdf",
            location: "Slide 12 · Monetary Policy",
            excerpt:
              "When the central bank increases M/P, money market equilibrium requires a lower interest rate r for any income Y, shifting LM right.",
          },
          {
            id: 2,
            file: "Problem_Set_3_Solutions.pdf",
            location: "Page 3 · Question 2(b)",
            excerpt:
              "Lower r reduces borrowing costs for firms, increasing planned investment I(r) and moving the economy down along the IS schedule to higher Y*.",
          },
        ],
      },
      {
        prompt: "What causes the IS curve to become steeper?",
        answer:
          "The IS curve is steeper when investment is relatively insensitive to the interest rate (small b) or when the spending multiplier is small due to a lower marginal propensity to consume [1].",
        citations: [
          {
            id: 1,
            file: "Week_04_IS_LM_Model.pdf",
            location: "Slide 7 · Slope of IS",
            excerpt:
              "Slope dY/dr depends inversely on investment sensitivity b and the multiplier 1/(1 - MPC). Smaller b yields a steeper IS curve.",
          },
        ],
      },
    ],
  },
  {
    id: "bio110",
    code: "BIO 110",
    name: "Cell & Molecular Biology",
    files: ["Ch5_Cellular_Respiration.pptx", "Lab_03_Enzyme_Kinetics.pdf"],
    questions: [
      {
        prompt: "Where does the proton gradient form during oxidative phosphorylation?",
        answer:
          "Complexes I, III, and IV of the electron transport chain pump H+ ions from the mitochondrial matrix into the intermembrane space, creating an electrochemical gradient across the inner mitochondrial membrane [1]. ATP synthase then uses this proton-motive force to phosphorylate ADP [2].",
        citations: [
          {
            id: 1,
            file: "Ch5_Cellular_Respiration.pptx",
            location: "Slide 24 · Electron Transport Chain",
            excerpt:
              "Protons accumulate in the intermembrane space (low pH, positive charge relative to the matrix), establishing the proton-motive force.",
          },
          {
            id: 2,
            file: "Ch5_Cellular_Respiration.pptx",
            location: "Slide 27 · Chemiosmosis",
            excerpt:
              "As H+ flows back into the matrix through the F0/F1 ATP synthase rotor, conformational changes catalyze ADP + Pi -> ATP.",
          },
        ],
      },
      {
        prompt: "How does a competitive inhibitor change Km and Vmax?",
        answer:
          "A competitive inhibitor increases the apparent Km (more substrate is needed to reach half-maximal velocity) while leaving Vmax unchanged, because high substrate concentrations can outcompete the inhibitor [1].",
        citations: [
          {
            id: 1,
            file: "Lab_03_Enzyme_Kinetics.pdf",
            location: "Page 2 · Michaelis-Menten Analysis",
            excerpt:
              "Competitive binding at the active site raises apparent Km by factor (1 + [I]/Ki). Vmax remains constant as [S] -> infinity.",
          },
        ],
      },
    ],
  },
];

const WORKFLOW_STEPS = [
  {
    num: "1",
    title: "Connect Google Classroom",
    description:
      "Sign in with your Google account and pick the courses you want to study. Vidyra pulls in your lecture slides, PDFs, and assignments.",
    detail: "Supports PDF, PPTX, DOCX, and Google Docs attached to your classes.",
  },
  {
    num: "2",
    title: "Index your course files",
    description:
      "Each course gets its own isolated search index. Your files are split into chunks and indexed so nothing leaks between classes.",
    detail: "Only your uploaded and synced coursework is searched — never random web results.",
  },
  {
    num: "3",
    title: "Ask questions in plain English",
    description:
      "Ask about a theorem, a homework prompt, or a lecture slide. Answers stream back in real time as they are generated.",
    detail: "Switch courses anytime from the chat dropdown without losing your history.",
  },
  {
    num: "4",
    title: "Verify every citation",
    description:
      "Every claim links back to the exact file name, page number, and quoted snippet so you can check it yourself before exams.",
    detail: "If a topic isn't covered in your materials, Vidyra tells you instead of guessing.",
  },
];

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  const [selectedCourseId, setSelectedCourseId] = useState<string>(DEMO_COURSES[0].id);
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<number>(0);
  const [activeCitationId, setActiveCitationId] = useState<number>(1);
  const [revealedWords, setRevealedWords] = useState<number>(999);

  // Redirect authenticated users to dashboard without blocking initial render.
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const currentCourse =
    DEMO_COURSES.find((c) => c.id === selectedCourseId) || DEMO_COURSES[0];
  const currentQuestion =
    currentCourse.questions[selectedQuestionIdx] || currentCourse.questions[0];
  const words = currentQuestion.answer.split(" ");
  const isStreaming = revealedWords < words.length;
  const activeCitation =
    currentQuestion.citations.find((c) => c.id === activeCitationId) ||
    currentQuestion.citations[0];

  // Stream words smoothly whenever user picks a question or hits replay
  useEffect(() => {
    if (revealedWords >= words.length) return;
    const timer = setTimeout(() => {
      setRevealedWords((prev) => Math.min(prev + 3, words.length));
    }, 28);
    return () => clearTimeout(timer);
  }, [revealedWords, words.length]);

  const selectCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setSelectedQuestionIdx(0);
    setActiveCitationId(1);
    setRevealedWords(0);
  };

  const selectQuestion = (idx: number) => {
    setSelectedQuestionIdx(idx);
    setActiveCitationId(1);
    setRevealedWords(0);
  };

  const replayAnswer = () => {
    setRevealedWords(0);
  };

  const comparisons = [
    {
      generic: "Invents page numbers or quotes that don't exist",
      vidyra: "Links directly to the file, page, and slide snippet",
    },
    {
      generic: "Mixes up definitions from different courses",
      vidyra: "Keeps every classroom in its own separate index",
    },
    {
      generic: "Requires copying and pasting slides into every prompt",
      vidyra: "Syncs directly with your Google Classroom materials",
    },
    {
      generic: "Guesses confidently when something isn't in your notes",
      vidyra: "Only answers from your indexed course documents",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="font-serif text-xl font-normal tracking-tight text-foreground hover:opacity-80 transition-opacity"
            >
              Vidyra
            </Link>
            <nav className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
              <a href="#demo" className="hover:text-foreground transition-colors">
                Interactive demo
              </a>
              <a href="#how-it-works" className="hover:text-foreground transition-colors">
                How it works
              </a>
              <a href="#compare" className="hover:text-foreground transition-colors">
                Why Vidyra
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Link href="/login">
              <Button
                variant="ghost"
                className="text-sm text-foreground/80 hover:text-foreground h-9 px-4"
              >
                Sign in
              </Button>
            </Link>
            <Link href="/login">
              <Button className="h-9 px-5 text-sm bg-primary text-primary-foreground hover:bg-primary/90">
                Get started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border py-20 sm:py-28">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-3xl">
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-[64px] font-normal tracking-tight leading-[1.06] text-foreground text-balance mb-6">
                Study from your syllabus, not the internet.
              </h1>

              <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-2xl mb-10">
                Vidyra connects to your Google Classroom, indexes your lecture slides and PDFs, and answers your questions with citations back to the exact page.
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/login">
                  <Button
                    size="lg"
                    className="h-12 px-7 text-sm bg-primary text-primary-foreground hover:bg-primary/90 gap-2 w-full sm:w-auto"
                  >
                    Sign in with Google
                    <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </Link>
                <a href="#demo">
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-12 px-7 text-sm border-border hover:bg-card w-full sm:w-auto"
                  >
                    Try interactive demo
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Demo */}
        <section id="demo" className="border-b border-border py-20 lg:py-24 bg-card/20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-serif text-3xl sm:text-4xl text-foreground font-normal tracking-tight mb-2">
                  See how answers are cited
                </h2>
                <p className="text-muted-foreground text-base max-w-xl">
                  Pick a course, click a question, and click any citation badge to inspect the exact passage from the source file.
                </p>
              </div>

              {/* Course Tabs */}
              <div className="flex flex-wrap gap-2">
                {DEMO_COURSES.map((course) => {
                  const active = course.id === currentCourse.id;
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => selectCourse(course.id)}
                      className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer border ${
                        active
                          ? "bg-foreground text-background border-foreground"
                          : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-foreground/30"
                      }`}
                    >
                      {course.code}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Workspace Mock */}
            <div className="border border-border rounded-xl bg-card overflow-hidden">
              {/* Top Bar of Demo */}
              <div className="border-b border-border px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-background/40">
                <div className="flex items-center gap-3 text-sm">
                  <span className="font-medium text-foreground">{currentCourse.name}</span>
                  <span className="text-muted-foreground hidden sm:inline">·</span>
                  <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
                    {currentCourse.files.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary/60 text-secondary-foreground"
                      >
                        <FileText className="w-3 h-3" />
                        {f}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={replayAnswer}
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay stream
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* Left: Questions + Streaming Answer */}
                <div className="lg:col-span-7 p-6 border-b lg:border-b-0 lg:border-r border-border space-y-6">
                  {/* Question Selector */}
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Ask a question</p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      {currentCourse.questions.map((q, idx) => {
                        const isSelected = idx === selectedQuestionIdx;
                        return (
                          <button
                            key={q.prompt}
                            type="button"
                            onClick={() => selectQuestion(idx)}
                            className={`text-left text-xs px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer flex-1 ${
                              isSelected
                                ? "border-primary bg-primary/10 text-foreground"
                                : "border-border bg-background/50 text-muted-foreground hover:text-foreground hover:border-foreground/30"
                            }`}
                          >
                            {q.prompt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Answer Display */}
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground">Answer</p>
                    <div className="text-sm sm:text-[15px] leading-relaxed text-foreground min-h-[104px]">
                      {words.slice(0, revealedWords).join(" ")}
                      {isStreaming && (
                        <span className="inline-block w-1.5 h-4 bg-primary ml-1 align-middle animate-pulse" />
                      )}
                    </div>

                    {/* Clickable Citation Pills */}
                    <div className="pt-3 flex flex-wrap items-center gap-2">
                      <span className="text-xs text-muted-foreground mr-1">Sources:</span>
                      {currentQuestion.citations.map((cit) => {
                        const isActive = cit.id === activeCitation?.id;
                        return (
                          <button
                            key={cit.id}
                            type="button"
                            onClick={() => setActiveCitationId(cit.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs transition-colors cursor-pointer border ${
                              isActive
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/30"
                            }`}
                          >
                            <span className="font-semibold">[{cit.id}]</span>
                            <span className="truncate max-w-[180px]">{cit.file}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right: Source Excerpt Viewer */}
                <div className="lg:col-span-5 p-6 bg-background/40 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Source excerpt [{activeCitation.id}]</span>
                      <span>{activeCitation.location}</span>
                    </div>

                    <div className="p-4 rounded-lg border border-border bg-card space-y-2">
                      <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                        <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{activeCitation.file}</span>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed border-l-2 border-primary pl-3 py-0.5">
                        &ldquo;{activeCitation.excerpt}&rdquo;
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Click any source badge on the left to switch passages.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-b border-border py-20 lg:py-24">
          <div className="max-w-6xl mx-auto px-6">
            <div className="mb-14">
              <h2 className="font-serif text-3xl sm:text-4xl text-foreground font-normal tracking-tight mb-4">
                How it works
              </h2>
              <p className="text-muted-foreground text-base max-w-xl leading-relaxed">
                Four steps from your Google Classroom to a cited, accurate answer.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-stretch gap-3">
              {WORKFLOW_STEPS.map((step, idx) => (
                <div key={step.num} className="contents lg:flex lg:flex-1 lg:items-stretch lg:gap-3">
                  <div className="flex lg:flex-col items-start gap-4 p-5 border border-border bg-card rounded-lg flex-1">
                    <div className="flex items-center justify-between w-full">
                      <span className="text-2xl font-serif text-primary font-normal shrink-0">
                        {step.num}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground mb-2 leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <div className="hidden lg:flex items-center justify-center text-muted-foreground/50 text-lg shrink-0">
                      →
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Comparison */}
        <section id="compare" className="border-b border-border py-20 lg:py-24 bg-card/20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-4 space-y-3">
                <h2 className="font-serif text-3xl sm:text-4xl text-foreground font-normal tracking-tight leading-snug">
                  Citations, not guesses.
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  General chatbots answer from training data and invent references. Vidyra stays strictly inside your course files.
                </p>
              </div>

              <div className="lg:col-span-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 border border-border rounded-lg overflow-hidden">
                  <div className="bg-card p-6 border-b sm:border-b-0 sm:border-r border-border">
                    <p className="text-xs font-medium text-muted-foreground mb-4">
                      Generic chatbot
                    </p>
                    <ul className="space-y-3">
                      {comparisons.map((c, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-sm text-muted-foreground"
                        >
                          <span className="text-muted-foreground/60 mt-0.5 shrink-0">✕</span>
                          <span>{c.generic}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="bg-card p-6">
                    <p className="text-xs font-medium text-foreground mb-4">Vidyra</p>
                    <ul className="space-y-3">
                      {comparisons.map((c, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-sm text-foreground"
                        >
                          <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                          <span>{c.vidyra}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="py-20 lg:py-24">
          <div className="max-w-6xl mx-auto px-6">
            <div className="border border-border rounded-xl bg-card p-10 sm:p-14 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="max-w-xl space-y-3">
                <h2 className="font-serif text-3xl sm:text-4xl text-foreground font-normal tracking-tight leading-tight">
                  Ready to study from your own notes?
                </h2>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  Sign in with Google, pick your courses, and start asking questions backed by citations.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 shrink-0">
                <Link href="/login">
                  <Button
                    size="lg"
                    className="h-12 px-7 text-sm bg-primary text-primary-foreground hover:bg-primary/90 gap-2 w-full sm:w-auto"
                  >
                    Sign in with Google
                    <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </Link>
                <Link href="/register">
                  <Button
                    size="lg"
                    variant="outline"
                    className="h-12 px-7 text-sm border-border w-full sm:w-auto"
                  >
                    Create account
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-10 bg-background">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="font-serif text-lg text-foreground">Vidyra</span>
            <p className="text-xs text-muted-foreground">
              Study tool grounded in your course materials.
            </p>
          </div>
          <div className="flex items-center gap-6 text-xs text-muted-foreground">
            <Link href="/login" className="hover:text-foreground transition-colors">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-foreground transition-colors">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
