"use client";

import { useState } from "react";
import "@/components/learn/learn.css"; // the avatar colours
import type { CourseView as CourseViewData, ModuleView } from "@/lib/learn/course-view";
import type { LevelOption } from "@/lib/learn/learner-level";
import { CheckpointCard, LessonCard, MobileBar } from "./LessonCard";
import { LevelMenu } from "./LevelMenu";
import { ModuleDropdown } from "./ModuleDropdown";
import { ModuleList } from "./ModuleList";
import { CHECKPOINT_ID, ModulePanel } from "./ModulePanel";

/**
 * The course map. Wide screens show three columns (module list, the chosen module, the chosen lesson); tablets swap the list
 * for a dropdown; phones stack everything and pin the chosen lesson above the tab bar. The DOM order is the phone order.
 */
export function CourseView({ course, level, levels }: { course: CourseViewData; level: LevelOption; levels: LevelOption[] }) {
  const nextLesson = course.modules.flatMap((module) => module.lessons).find((lesson) => lesson.id === course.nextLessonId) ?? null;
  const startModule = course.modules.find((module) => module.lessons.some((lesson) => lesson.id === nextLesson?.id)) ?? course.modules[course.modules.length - 1];
  const [moduleId, setModuleId] = useState(startModule.id);
  const [selectedId, setSelectedId] = useState<string>(nextLesson?.id ?? startModule.lessons[0]?.id ?? CHECKPOINT_ID);
  const [showDone, setShowDone] = useState(false);

  const current = course.modules.find((module) => module.id === moduleId) ?? startModule;
  const lesson = selectedId === CHECKPOINT_ID ? null : (current.lessons.find((l) => l.id === selectedId) ?? current.lessons.find((l) => l.id === nextLesson?.id) ?? current.lessons[0] ?? null);
  const percent = course.total === 0 ? 0 : Math.round((course.completed / course.total) * 100);

  const chooseModule = (target: ModuleView) => {
    setModuleId(target.id);
    setShowDone(false);
    // Show the lesson to do next if it is in this module, otherwise the one in progress or open, otherwise the first.
    setSelectedId((target.lessons.find((l) => l.id === nextLesson?.id) ?? target.lessons.find((l) => l.status === "started" || l.status === "available") ?? target.lessons[0])?.id ?? CHECKPOINT_ID);
  };

  return (
    <div className="flex flex-col max-lg:min-h-0 max-lg:flex-1">
      {/* Below the wide layout this scrolls on its own, so the lesson bar under it stays put and nothing slides behind it. */}
      <div className="space-y-5 max-lg:min-h-0 max-lg:flex-1 max-lg:overflow-y-auto max-lg:pb-4">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-title-lg">{course.title}</h1>
        <LevelMenu current={level} options={levels} />
        <div className="flex w-full items-center gap-3 text-sm text-ink-2 md:ml-auto md:w-auto">
          <span>
            <span className="md:hidden">
              {course.completed} of {course.total} done
            </span>
            <span className="hidden md:inline">
              {course.modules.length} {course.modules.length === 1 ? "module" : "modules"} · {course.total} lessons · {course.completed} done
            </span>
          </span>
          <div
            role="progressbar"
            aria-label="Course progress"
            aria-valuemin={0}
            aria-valuemax={course.total}
            aria-valuenow={course.completed}
            className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-secondary md:w-40 md:flex-none"
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] min-[1300px]:grid-cols-[17rem_minmax(0,1fr)_21rem] min-[1300px]:gap-5">
        <ModuleDropdown modules={course.modules} current={current} onChoose={chooseModule} />
        <ModuleList modules={course.modules} currentId={current.id} onChoose={chooseModule} />
        <ModulePanel module={current} lead={course.lead} nextLessonId={course.nextLessonId} selectedId={lesson?.id ?? CHECKPOINT_ID} onSelect={setSelectedId} showDone={showDone} onToggleDone={() => setShowDone((open) => !open)} />
        <aside className="hidden lg:sticky lg:top-6 lg:block">{lesson ? <LessonCard lesson={lesson} isNext={lesson.id === course.nextLessonId} /> : <CheckpointCard module={current} />}</aside>
      </div>

      </div>
      <MobileBar lesson={lesson} module={current} isNext={lesson?.id === course.nextLessonId} />
    </div>
  );
}
