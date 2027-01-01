"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CalendarDays } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { CourseGrid, SyncCourses } from "@/components/courses";
import { Composer } from "@/components/composer";
import { Sessions } from "@/components/sessions";

export default function Home() {
  const { courses, user, pendingQuestion, courseError } = useAuth();
  const [question, setQuestion] = useState("");
  const [course, setCourse] = useState("");
  const router = useRouter();
  function ask(text: string) {
    pendingQuestion.current = text;
    router.push(course ? "/chat?course=" + encodeURIComponent(course) : "/chat");
  }
  return (
    <>
      <section className="hero">
        <div className="date">
          <CalendarDays size={15} />
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
        <h1>
          What are we studying <em>today?</em>
        </h1>
        <Composer
          value={question}
          setValue={setQuestion}
          course={course}
          onCourse={setCourse}
          onAsk={ask}
        />
      </section>
      <section className="homeSection">
        <div className="row">
          <h2>Your courses</h2>
          <Link className="textLink" href="/classrooms">
            View all <ArrowRight size={16} />
          </Link>
        </div>
        {user && !courses.length && !courseError ? (
          <div className="empty">
            <p>Bring in your courses from Google Classroom to get started.</p>
            <SyncCourses />
          </div>
        ) : (
          <CourseGrid courses={courses.slice(0, 3)} />
        )}
      </section>
      <section className="homeSection">
        <div className="row">
          <h2>Recent chats</h2>
          <Link className="textLink" href="/chat?history">
            View all <ArrowRight size={16} />
          </Link>
        </div>
        <Sessions />
      </section>
    </>
  );
}
