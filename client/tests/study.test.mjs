import { test } from "node:test";
import assert from "node:assert/strict";
import { answerSources, cleanExcerpt, normalizeCitations, readAnswer } from "../lib/api.ts";
import { sampleCourses, sampleMaterials, sampleAnswer, prompts } from "../lib/demo.ts";

function stream(text) {
  // Deliver one byte per chunk, including the middle of a Unicode character.
  return new ReadableStream({
    start(controller) {
      for (const byte of new TextEncoder().encode(text)) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
}

test("a split SSE stream preserves repeated tokens, Unicode and source numbers", async () => {
  const answer = 'data: {"type":"answer","content":"π"}\r\n\r\n';
  const citation = 'data: {"type":"citations","citations":[{"number":1}]}\n\n';
  const updates = [];
  const result = await readAnswer(stream(answer + answer + citation + "data: [DONE]\n\n"), (text) =>
    updates.push(text),
  );
  assert.deepEqual(updates, ["π", "ππ"]);
  assert.equal(result.citations[0].number, 1);
});

test("only cited passages appear when a reply uses numbered references", () => {
  const citations = [{ number: 1 }, { number: 2 }, { number: 3 }];
  assert.deepEqual(answerSources({ content: "See 【2】 and [3].", citations }), citations.slice(1));
  assert.deepEqual(answerSources({ content: "No explicit reference", citations }), citations);
});

test("extended source labels select one passage and PDF markup stays out of excerpts", () => {
  const content = "See page eight【1†source: example.pdf, page 8】.";
  const citations = [{ number: 1 }, { number: 2 }];
  assert.equal(normalizeCitations(content), "See page eight[1].");
  assert.deepEqual(answerSources({ content, citations }), [citations[0]]);
  const excerpt = "<!-- Start of picture text -->A<br>\uf031 B<br><!-- End of picture text -->";
  assert.equal(cleanExcerpt(excerpt), "A\n• B");
});

test("history can return null citations for a saved question", () => {
  assert.deepEqual(answerSources({ role: "user", content: "Why?", citations: null }), []);
});

test("a dropped connection cannot silently finish an answer", async () => {
  await assert.rejects(
    readAnswer(stream('data: {"type":"answer","content":"partial"}\n\n'), () => {}),
    /interrupted/,
  );
});

test("each sample prompt retrieves its course note", () => {
  for (const course of sampleCourses) {
    const materials = sampleMaterials(course.id);
    assert.equal(materials.length, course.total_files);
    prompts(course.id).forEach((question, i) => {
      const result = sampleAnswer(question, course.id);
      assert.equal(result.citations[0].file_name, materials[i].drive_name);
    });
  }
  assert.equal(sampleAnswer("What is mitosis?", "cs").citations, undefined);
});

import { normalizeMath } from "../lib/math.ts";

test("chat supports display and inline math without changing code or citations", () => {
  assert.equal(normalizeMath("\\[\\text{IQR}=Q_{3}-Q_{1}\\] [1]").trim(), "$$\n\\text{IQR}=Q_{3}-Q_{1}\n$$\n\n [1]");
  assert.equal(normalizeMath("Use \\(x^2\\) and $y$."), "Use $x^2$ and $y$.");
  assert.equal(normalizeMath("`\\(x\\)`"), "`\\(x\\)`");
});
