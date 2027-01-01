"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";
import { CourseGrid, SyncCourses } from "@/components/courses";
import { useAuth } from "@/lib/auth-context";

export default function CoursesPage() {
  const { courses, user } = useAuth();
  const [filter, setFilter] = useState("");
  const results = courses.filter((c) =>
    (c.name + " " + (c.section || "")).toLowerCase().includes(filter.trim().toLowerCase()),
  );
  return (
    <>
      <div className="row heading">
        <h1>Your courses</h1>
        {user ? (
          <SyncCourses />
        ) : (
          <Link className="btn" href="/login">
            Connect Classroom
          </Link>
        )}
      </div>
      <label className="search">
        <Search size={17} />
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Search courses"
          placeholder="Search courses"
        />
      </label>
      <CourseGrid courses={results} />
    </>
  );
}
