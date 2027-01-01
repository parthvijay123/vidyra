# Vidyra

Vidyra helps students find an explanation in their own course materials. Choose a course, ask a question, then expand a numbered reference to see the passage behind the answer.

[Demo walkthrough and engineering decisions](docs/walkthrough.md)

## Try the demo

Use Node.js 22.18+ or 24 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev:client
```

Open [localhost:3000](http://localhost:3000). Choose **Data Structures**, ask **Why is binary search logarithmic?**, then open **[1] Search algorithms.txt**.

The demo runs entirely in the browser. It matches keywords against ten sample notes and shows a prepared explanation and the original passage. It needs no Google account, database or model key. Reloading restores the sample chat history.

## Connect Google Classroom

The live app uses Next.js and TypeScript for the interface, FastAPI for the API and PostgreSQL with pgvector for storage. Use Python 3.11 or 3.12 and an empty development database with the `vector` extension enabled.

For Supabase, open **Connect → Session pooler** in your project. Copy the connection URI into `server/.env` as `DATABASE_URL`, change the scheme to `postgresql+asyncpg://` and replace the password placeholder with the URL-encoded database password. Keep the exact pooler host and username from the dashboard. No local Docker container is needed. If the pooler reports “tenant or user not found”, check the project status and restore it if paused before changing credentials.

1. Set up the Python environment from the repository root. Copy the example files only on first setup.

   ```sh
   python3 -m venv server/venv
   server/venv/bin/python -m pip install -r server/requirements.txt
   cp -n server/.env.example server/.env
   cp -n client/.env.example client/.env.local
   ```

2. Fill in `server/.env`. Keep the credentials on the server.

   | Setting | Development value |
   | --- | --- |
   | `DATABASE_URL` | Supabase session pooler URI as described above |
   | `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` | Project URL and publishable key from the same project |
   | `STORAGE_TOKEN` | A separate random value from `openssl rand -hex 32` |
   | `SECRET_KEY` and `JWT_SECRET` | Run `openssl rand -hex 32` separately for each |
   | `FERNET_KEY` | Run `server/venv/bin/python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'` |
   | `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` | Google OAuth web client with Classroom and Drive APIs enabled |
   | `GOOGLE_REDIRECT_URI` | `http://localhost:3000/api/auth/callback` |
   | `CLIENT_URL` and `FRONTEND_URL` | `http://localhost:3000` |
   | `GROQ_API_KEY` | Answer generation and image processing |
   | `GEMINI_API_KEY` | Embeddings for document chunks and queries |

3. Register the exact redirect URI above with Google. Add your Google account as a test user if the OAuth app is in testing. The callback goes through Next.js so the browser receives the session cookies on the frontend host. The client proxy reads `BACKEND_URL` from `client/.env.local`, defaulting to `http://localhost:8000`.

4. Stop the standalone client and run `npm run dev` to start both services. Open [the app](http://localhost:3000) and check [API health](http://localhost:8000/health). Health confirms that the process is running. It does not test the database or external providers.

5. For a fresh Supabase project, keep the Data API disabled during setup. Vidyra uses FastAPI for all database access. Once the app, vector store and chat history tables exist, [server/supabase.sql](server/supabase.sql) enables row-level security and removes direct access for browser roles on those nine tables. Only use this script for a backend-only setup.

6. Create a private Storage bucket named `vidyra-files`. In a copy of [server/storage.sql](server/storage.sql), replace `<hex digest>` with the output of the following command and run the SQL in Supabase. The policy requires the backend token for this bucket. Avoid broader policies that also grant access to these objects.

   ```sh
   server/venv/bin/python -c 'from dotenv import dotenv_values; import hashlib; t = dotenv_values("server/.env")["STORAGE_TOKEN"]; assert len(t) == 64; print(hashlib.sha256(t.encode()).hexdigest())'
   ```

7. Sign in, choose **Sync Classroom**, then open a course. Use **Sync files** to import Drive attachments or **Upload file** to add a local file. Choose **Index** and wait for **Indexed**. Try **Ask about this course** and compare an answer with its source.

The API, vector store and chat history verify the Supabase database hostname and certificate using the bundled [Supabase root CA](server/app/core/prod-ca-2021.crt). For an existing installation, apply the schema update in `server/supabase.sql` and sync each course again to copy older Drive files. Re-upload any files added manually from disk.

Indexing and chat send content to the configured providers. Use materials you have permission to process. Keep local development settings out of production. For an HTTPS deployment, set `DEBUG=false`, `AUTH_COOKIE_SECURE=true`, update the frontend origins and Google callback, and set `BACKEND_URL` to the API origin.

## How a live question works

1. **Import** — FastAPI associates Classroom courses and files with the signed-in user. Uploads are checked for ownership, supported extension and size.
2. **Index** — A background task extracts text, splits it into overlapping passages, embeds them and saves the vectors with file, course and page metadata. The interface polls while work is active.
3. **Retrieve** — The course search tool combines PostgreSQL keyword matches and semantic matches. It merges the ranked lists and numbers the retrieved passages.
4. **Answer** — The chat endpoint streams text, source metadata and a completion marker through the Next.js proxy. The browser buffers partial events. LangGraph checkpoints retain conversation state and source data for new searches.

## Checks

```sh
npm run typecheck
npm test --prefix client
npm run build
(cd server && venv/bin/python -m unittest discover -s tests -v)
```

The tests use local fixtures and mocks. A live integration check still needs a Google account, a database and provider access.

## Limits

- Model answers may include general knowledge or omit citations. Verify important claims against the source. Older conversations created before source metadata was saved may lack excerpts.
- Background work runs in the API process. A restart can interrupt a job. Original files stay in private Supabase Storage. Indexing uses a temporary directory for document parsing.
- The chat history view reads the latest checkpoint. Long conversations may be summarized.
