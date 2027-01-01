"""Exercise the boundaries of the study flow without a DB, Google or model calls."""
import os
import unittest
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

from cryptography.fernet import Fernet
from fastapi import HTTPException

os.environ["FERNET_KEY"] = Fernet.generate_key().decode()
os.environ["DATABASE_URL"] = "postgresql+asyncpg://localhost/vidyra_test"

from app.api.routes import chat, files, indexing
from app.core.database import init_db
from app.core.config import VidyraSettings
from app.services import storage
from app.rag.agent import stream_agent
from app.rag.memory import get_session_messages
from app.rag.retriever import HybridRetriever, _build_pipeline
from langchain_core.documents import Document
from app.rag.tools import _make_search_course_materials


class StudyTests(unittest.IsolatedAsyncioTestCase):
    def test_supabase_requires_verified_tls_even_in_debug(self):
        config = VidyraSettings(
            _env_file=None, DEBUG=True,
            DATABASE_URL="postgresql+asyncpg://example.pooler.supabase.com/postgres?sslmode=disable",
        )
        self.assertFalse(config.local_database)
        for url in (config.PG_SYNC_URL, config.PG_CONNINFO):
            self.assertIn("sslmode=verify-full", url)
            self.assertIn("prod-ca-2021.crt", url)

    async def test_storage_rejects_a_different_owner(self):
        with self.assertRaises(ValueError):
            await storage.download("student", "file", "other/file")

    @patch.object(storage, "discard")
    @patch.object(storage, "upload", return_value="student/file")
    async def test_failed_insert_removes_uploaded_object(self, upload, discard):
        db = AsyncMock()
        db.add = MagicMock()
        db.scalar.return_value = "course"
        db.commit.side_effect = RuntimeError("insert failed")
        file = SimpleNamespace(filename="notes.txt", content_type="text/plain", read=AsyncMock(return_value=b"data"))
        with self.assertRaisesRegex(RuntimeError, "insert failed"):
            await files.upload_file(file, "course", SimpleNamespace(id="student"), db)
        upload.assert_awaited_once()
        discard.assert_awaited_once_with("student/file")

    @patch("app.core.database.engine")
    async def test_paused_database_stops_startup(self, engine):
        engine.begin.side_effect = RuntimeError("FATAL (ENOTFOUND) tenant/user not found")
        with self.assertRaisesRegex(RuntimeError, "Supabase project is paused"):
            await init_db()

    def test_sessions_belong_to_one_user(self):
        session = chat.owned_session("student", None)
        self.assertEqual(chat.owned_session("student", session), session)
        for other in ("stranger", "stud"):
            with self.assertRaises(HTTPException) as error:
                chat.owned_session(other, session)
            self.assertEqual(error.exception.status_code, 403)

    async def test_upload_requires_own_course_before_reading_file(self):
        upload = AsyncMock()
        db = AsyncMock()
        db.scalar.return_value = None
        with self.assertRaises(HTTPException) as error:
            await files.upload_file(upload, "course", SimpleNamespace(id="student"), db)
        self.assertEqual(error.exception.status_code, 404)
        upload.read.assert_not_called()

    async def test_unsupported_upload_is_rejected(self):
        db = AsyncMock()
        db.scalar.return_value = "course"
        with self.assertRaises(HTTPException) as error:
            await files.upload_file(SimpleNamespace(filename="notes.exe"), "course", SimpleNamespace(id="student"), db)
        self.assertEqual(error.exception.status_code, 415)

    def test_server_key_is_enough_for_indexing(self):
        with patch.object(indexing.settings, "GROQ_API_KEY", "gsk_" + "a" * 20) as key:
            self.assertEqual(indexing.indexing_key(None), key)

    @patch("app.rag.vector_store.VidyraVectorStore")
    @patch("app.rag.tools.build_retriever")
    async def test_search_results_arrive_before_stream_completion(self, retriever, store):
        store.return_value.list_indexed_files.return_value = []
        retriever.return_value.invoke.return_value = HybridRetriever._expand_context([
            Document(metadata={"file_name": "graphs.pdf", "page_number": 4, "context_before": "a" * 800},
                     page_content="BFS uses a queue.")
        ])
        sources = []
        search = _make_search_course_materials("student", "unused", "course", sources)
        self.assertIn("[1]", search.invoke({"query": "BFS"}))
        self.assertEqual(sources[0]["text_snippet"], "BFS uses a queue.")
        self.assertIn("[2]", search.invoke({"query": "queue"}))
        agent = MagicMock()
        agent.stream.return_value = [(SimpleNamespace(content="Use a queue [1]."), {})]
        events = [frame async for frame in stream_agent(agent, "BFS?", "student_chat", sources, "course")]
        self.assertIn('"type": "answer"', events[0])
        self.assertIn('"type": "citations"', events[-2])
        self.assertIn('"file_name": "graphs.pdf"', events[-2])
        self.assertIn('"page_number": 4', events[-2])
        self.assertEqual(events[-1], "data: [DONE]\n\n")


    @patch("app.rag.memory._get_checkpointer")
    @patch("app.rag.vector_store.VidyraVectorStore")
    @patch("app.rag.tools.build_retriever")
    def test_history_keeps_citations_on_the_right_answer(self, retriever, store, checkpointer):
        store.return_value.list_indexed_files.return_value = []
        retriever.return_value.invoke.return_value = [
            SimpleNamespace(metadata={"file_name": "graphs.pdf"}, page_content="Use a queue.")
        ]
        search = _make_search_course_materials("student", "unused")
        tool_result = search.invoke({
            "type": "tool_call", "id": "call_1", "name": search.name, "args": {"query": "BFS"}
        })
        messages = [
            SimpleNamespace(type="human", content="BFS?"),
            tool_result,
            SimpleNamespace(type="ai", content="Use a queue [1]."),
            SimpleNamespace(type="human", content="Thanks"),
            SimpleNamespace(type="ai", content="You’re welcome."),
        ]
        checkpointer.return_value.get_tuple.return_value.checkpoint = {
            "channel_values": {"messages": messages}
        }
        history = get_session_messages("student_1")
        self.assertEqual(history[1]["citations"][0]["file_name"], "graphs.pdf")
        self.assertEqual(history[3]["citations"], [])


    @patch("app.rag.retriever.VidyraVectorStore")
    def test_course_filter_applies_even_before_first_index(self, store):
        _build_pipeline("student", "unused", "course")
        store.assert_called_once_with(user_id="student")
        options = store.return_value.get_retriever.call_args.kwargs["search_kwargs"]
        self.assertEqual(options["filter"], {"course_id": "course"})
