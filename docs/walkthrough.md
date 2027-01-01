# Walking through Vidyra

## A one-minute demo

1. Open **Data Structures** and expand **Search algorithms.txt**. Point out the line about halving the search space.
2. Choose **Ask about this course** and ask **Why is binary search logarithmic?** Open the numbered reference. Compare the worked example with the original note.
3. Start a new chat, choose **Cell Biology**, and ask the same question. The demo reports that it cannot match the question to a biology note. Ask **What is osmosis?** to show a match.
4. Open **History** and return to the first conversation. Explain that the public demo uses prepared examples. In a configured account, the server retrieves passages and a model writes the answer.

## Three decisions worth explaining

### Why index the file separately?

A file can already be in storage while its text is still being extracted. Keeping a status in the database makes that distinction visible. The upload completes quickly, then the user chooses which files to index. The client checks progress every three seconds while work is active and stops when the page closes.

A second click can arrive before the first job finishes. The single-file endpoint locks the row during the status check and commits the change before starting the job. Batch indexing skips locked rows. The tradeoff is that the work still depends on the API process staying alive.

Read [the indexing routes](../server/app/api/routes/indexing.py) and [the course page](../client/app/%28dashboard%29/classrooms/%5Bid%5D/page.tsx).

### Why use two kinds of search?

A keyword search is useful for a specific term like “BFS”. Vector search can find a related phrase like “visit nodes one level at a time”. The retriever gives passages a score based on their rank in each list. This avoids comparing raw scores measured on different scales. The user determines the collection, and the selected course narrows both searches.

A practical way to evaluate this would be to label a set of questions with the correct source page, then count how often that page appears among the first five results. Compare keyword search, semantic search and the combination on the same questions. Report a number only after running the comparison.

Read [the retriever](../server/app/rag/retriever.py) and [the search tool](../server/app/rag/tools.py).

### Why stream the response?

The student can read the first part while the model finishes. A network read might split a character or contain several events. The client decodes bytes incrementally, buffers data until it sees a complete event and appends each text fragment exactly once. The server sends references before the completion marker. If the connection ends early, the client reports an interruption and restores the question.

Read [the stream reader](../client/lib/api.ts) and [its tests](../client/tests/study.test.mjs). The first test sends one byte at a time and repeats the same Greek letter. It catches both broken Unicode decoding and accidental removal of legitimate repeated text.

## A concise project description

Built a study app with Next.js, FastAPI and PostgreSQL that imports Google Classroom materials, retrieves relevant passages with keyword and vector search, and streams answers with expandable source references.

## What to verify before a live demo

Use a test course with a small document you can inspect. Confirm that the file finishes indexing, the answer cites a relevant passage and the citation survives reopening history after a refresh. Then ask an unrelated question. The live tutor can supply general knowledge, so check whether it clearly identifies the limits of the course material.
