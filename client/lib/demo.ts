import type { Course, Material, Message, Session } from "./api";

const subjects = [
  { id: "cs", name: "Data Structures", section: "CS 201" },
  { id: "bio", name: "Cell Biology", section: "BIO 102" },
  { id: "astro", name: "Astronomy", section: "AST 101" },
];

const notes = [
  {
    course: "cs",
    file: "Stacks and queues",
    question: "How do stacks and queues differ?",
    terms: "stack queue lifo fifo",
    answer:
      "Use a stack when you need the newest item first, as in Undo. Use a queue when the earliest item should go first, as in a print queue.",
    source:
      "A stack is last in, first out (LIFO). Undoing edits is a stack operation because the most recent edit is undone first. A queue is first in, first out (FIFO). A printer takes the oldest waiting job first.",
  },
  {
    course: "cs",
    file: "Graph traversal",
    question: "When should I use BFS instead of DFS?",
    terms: "bfs dfs traversal graph breadth depth shortest path",
    answer:
      "Use BFS for the shortest path in an unweighted graph. It explores every vertex at the current distance before moving farther away. DFS can reach the destination by a longer route first.",
    source:
      "Breadth-first search (BFS) uses a queue to visit vertices one level at a time. It finds a shortest path by edge count in an unweighted graph. Depth-first search (DFS) uses a stack or recursion to follow a branch before backtracking.",
  },
  {
    course: "cs",
    file: "Search algorithms",
    question: "Why is binary search logarithmic?",
    terms: "binary search sorted logarithmic complexity",
    answer:
      "Each comparison cuts the search space in half. With 1,024 sorted items, just ten halvings leave one candidate. That gives O(log n) time.",
    source:
      "Binary search compares the target with the middle item of a sorted array. Each comparison discards roughly half of the remaining items, so the worst-case number of comparisons grows as O(log n).",
  },
  {
    course: "cs",
    file: "Hash tables",
    question: "How do hash tables handle collisions?",
    terms: "hash table collision chaining",
    answer:
      "One solution is separate chaining. Each bucket holds multiple entries, and lookup checks which key matches.",
    source:
      "A collision happens when two keys map to the same bucket. With separate chaining, the bucket stores a collection of entries and lookup compares their keys to find the right one.",
  },
  {
    course: "bio",
    file: "Cellular respiration",
    question: "What role do mitochondria play in ATP production?",
    terms: "mitochondria mitochondrion respiration atp energy",
    answer:
      "Mitochondria use a proton gradient to power ATP synthase. Think of the enzyme as a turbine driven by the flow of protons back into the mitochondrial matrix.",
    source:
      "The electron transport chain pumps protons across the inner mitochondrial membrane. As they flow back through ATP synthase, the enzyme uses that energy to make ATP from ADP and phosphate.",
  },
  {
    course: "bio",
    file: "Cell division",
    question: "How does mitosis differ from meiosis?",
    terms: "division mitosis meiosis chromosome",
    answer:
      "Mitosis preserves chromosome count in two daughter cells. Meiosis halves it and produces four haploid cells.",
    source:
      "Mitosis produces two daughter cells with the original chromosome count. Meiosis uses two divisions to produce four haploid cells with half the starting chromosome count.",
  },
  {
    course: "bio",
    file: "Membrane transport",
    question: "What is osmosis?",
    terms: "osmosis membrane transport water",
    answer:
      "Osmosis is water moving across a selective membrane toward lower water potential. At equal pressure, water moves toward the more concentrated solution.",
    source:
      "Osmosis is the net movement of water across a selectively permeable membrane toward lower water potential. At equal pressures, that generally means toward the side with more dissolved solute.",
  },
  {
    course: "astro",
    file: "Planetary motion",
    question: "What are Kepler’s three laws of planetary motion?",
    terms: "kepler law planetary motion orbit",
    answer:
      "Orbits are ellipses. Planets sweep out equal areas in equal times. Finally, orbital period squared is proportional to the semi-major axis cubed.",
    source:
      "Planets follow ellipses with the Sun at one focus. A line from the Sun to a planet sweeps out equal areas in equal times. The square of the orbital period is proportional to the cube of the semi-major axis.",
  },
  {
    course: "astro",
    file: "The outer planets",
    question: "What are Saturn’s rings made of?",
    terms: "saturn ring ice",
    answer:
      "Mostly water ice, with smaller amounts of dust and rock. The rings look continuous, but their particles orbit Saturn individually.",
    source:
      "Saturn’s rings consist mostly of water ice, with some dust and rocky material. Each particle follows its own orbit, so the rings do not rotate as one solid disk.",
  },
  {
    course: "astro",
    file: "Life of a star",
    question: "Why do stars shine?",
    terms: "sun stellar star fusion shine",
    answer:
      "Main-sequence stars shine because hydrogen nuclei fuse into helium. Some of the original mass is converted into energy.",
    source:
      "Main-sequence stars release energy by fusing hydrogen into helium in their cores. A small difference in mass becomes energy, which eventually escapes as light.",
  },
];

export const sampleCourses: Course[] = subjects.map((course) => {
  const count = notes.filter((note) => note.course === course.id).length;
  return { ...course, total_files: count, processed_files: count };
});

export function sampleMaterials(id: string): Material[] {
  return notes
    .filter((n) => n.course === id)
    .map((n) => ({
      id: n.file,
      drive_name: n.file + ".txt",
      processing_status: "completed",
      note: n.source,
    }));
}

export function prompts(course: string) {
  return (
    course
      ? notes.filter((n) => n.course === course)
      : subjects.map((s) => notes.find((n) => n.course === s.id)!)
  ).map((n) => n.question);
}

// The public demo is a small local text search. It never calls the model or reads an account.
export function sampleAnswer(question: string, course: string): Message {
  const words = question.toLowerCase().match(/[a-z]+/g) || [];
  const matches = notes
    .filter((n) => !course || n.course === course)
    .map((note) => ({
      note,
      score: note.terms
        .split(" ")
        .filter((term) => words.some((w) => w === term || w === term + "s")).length,
    }))
    .sort((a, b) => b.score - a.score);
  const best = matches[0];
  if (!best?.score)
    return {
      role: "assistant",
      content:
        "I couldn’t match that to the sample notes. Try one of the suggested questions below, or sign in to ask about your own materials.",
    };
  return {
    role: "assistant",
    content: best.note.answer + " [1]",
    citations: [{ number: 1, file_name: best.note.file + ".txt", text_snippet: best.note.source }],
  };
}

export const sampleSessions: Session[] = [notes[1], notes[4], notes[7]].map((note, i) => ({
  id: note.course,
  title: note.question,
  course_id: note.course,
  updated_at: new Date(Date.now() - [12, 123, 1520][i] * 60000).toISOString(),
  messages: [{ role: "user", content: note.question }, sampleAnswer(note.question, note.course)],
}));
