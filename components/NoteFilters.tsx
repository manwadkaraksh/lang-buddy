"use client";

import { useId } from "react";
import { FilterOptionButton, FilterPopover, focusRing, sectionLabel } from "@/components/FilterPopover";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Select } from "@/components/ui/select";
import {
  NOTE_DATE_LABELS,
  NOTE_SORT_OPTIONS,
  ORIGIN_LABELS,
  topicLabel,
  type CourseIndex,
  type NoteBrowse,
  type NoteDateRange,
  type NoteKind,
  type NoteOriginFilter,
  type NoteSort,
} from "@/lib/notes/browse";
import type { NoteTopic } from "@/lib/notes/config";
import type { NoteOrigin } from "@/lib/notes/types";
import { levelsIn, moduleOptionLabel } from "@/lib/content/course-index";
import { levelCode } from "@/lib/content/levels";
import { cn } from "@/lib/utils";

const KIND_OPTIONS: { value: NoteKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "curated", label: "Curated" },
  { value: "personal", label: "Personal" },
];

/** The Notes filters: note type, topic, module, lesson, sort (phones) and date, inside the shared Filters panel. */
export function NoteFilters({
  open,
  onOpenChange,
  activeCount,
  browse,
  onChange,
  onReset,
  topics,
  course,
  originCounts,
  total,
  resultCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount: number;
  browse: NoteBrowse;
  onChange: (browse: NoteBrowse) => void;
  onReset: () => void;
  topics: { topic: NoteTopic; count: number }[];
  course: CourseIndex;
  originCounts: Record<NoteOrigin, number>;
  total: number;
  resultCount: number;
}) {
  const sortId = useId();
  const originId = useId();
  const moduleId = useId();
  const originOptions = [
    { value: "all", label: `All notes (${total})` },
    ...(Object.keys(ORIGIN_LABELS) as NoteOrigin[]).map((origin) => ({ value: origin, label: `${ORIGIN_LABELS[origin]} (${originCounts[origin]})` })),
  ];
  const lessonId = useId();
  const levelSelectId = useId();
  const levels = levelsIn(course);
  const levelOptions = [{ value: "all", label: "All levels" }, ...levels.map((level) => ({ value: level, label: levelCode(level) }))];
  // With a level chosen, the Module and Lesson lists only offer that level's modules (every level has a Module 1).
  const modulesInLevel = browse.level === "all" ? course : course.filter((module) => module.level === browse.level);
  const moduleOptions = [{ value: "all", label: "All modules" }, ...modulesInLevel.map((module) => ({ value: module.id, label: moduleOptionLabel(module, course) }))];
  const lessonsInScope = (browse.module === "all" ? modulesInLevel : course.filter((module) => module.id === browse.module)).flatMap((module) => module.lessons);
  const lessonOptions = [{ value: "all", label: "All lessons" }, ...lessonsInScope.map((lesson) => ({ value: lesson.key, label: `${lesson.number}. ${lesson.title}` }))];

  return (
    <FilterPopover
      open={open}
      onOpenChange={onOpenChange}
      activeCount={activeCount}
      onReset={onReset}
      doneLabel={`Show ${resultCount} ${resultCount === 1 ? "note" : "notes"}`}
      desktopDoneVariant="outline"
    >
      {(isSheet) => (
        <>
          <div className="space-y-2">
            <p className={sectionLabel}>Note type</p>
            <SegmentedControl
              label="Note type"
              options={KIND_OPTIONS}
              value={browse.kind}
              onChange={(kind) => onChange({ ...browse, kind })}
              isFullWidth
            />
          </div>

          <fieldset className="space-y-2">
            <legend className={`${sectionLabel} mb-2`}>Topic</legend>
            <div className="grid grid-cols-2 gap-2">
              <FilterOptionButton
                label="All topics"
                count={total}
                isSelected={browse.topic === "all"}
                onClick={() => onChange({ ...browse, topic: "all" })}
              />
              {topics.map(({ topic, count }) => (
                <FilterOptionButton
                  key={topic}
                  label={topicLabel(topic)}
                  count={count}
                  isSelected={browse.topic === topic}
                  onClick={() => onChange({ ...browse, topic })}
                />
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <label htmlFor={originId} className={`${sectionLabel} block`}>
              Where from
            </label>
            <Select id={originId} value={browse.origin} options={originOptions} onValueChange={(value) => onChange({ ...browse, origin: value as NoteOriginFilter })} />
          </div>

          {course.length > 0 && (
            <div className="space-y-4">
              {levels.length > 1 && (
                <div className="space-y-2">
                  <label htmlFor={levelSelectId} className={`${sectionLabel} block`}>
                    Level
                  </label>
                  <Select
                    id={levelSelectId}
                    value={browse.level}
                    options={levelOptions}
                    onValueChange={(value) => onChange({ ...browse, level: value, module: "all", lesson: "all" })}
                  />
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1">
              <div className="space-y-2">
                <label htmlFor={moduleId} className={`${sectionLabel} block`}>
                  Module
                </label>
                <Select
                  id={moduleId}
                  value={browse.module}
                  options={moduleOptions}
                  onValueChange={(value) => {
                    const stillInside = value === "all" || course.find((module) => module.id === value)?.lessons.some((lesson) => lesson.key === browse.lesson);
                    onChange({ ...browse, module: value, lesson: stillInside ? browse.lesson : "all" });
                  }}
                />
              </div>
              <div className="space-y-2">
                <label htmlFor={lessonId} className={`${sectionLabel} block`}>
                  Lesson
                </label>
                <Select id={lessonId} value={browse.lesson} options={lessonOptions} onValueChange={(value) => onChange({ ...browse, lesson: value })} />
              </div>
            </div>
            </div>
          )}

          {/* On desktop Sort sits beside the Filters button, so the panel only has it on phones. */}
          {isSheet && (
            <div className="space-y-2">
              <label htmlFor={sortId} className={`${sectionLabel} block`}>
                Sort by
              </label>
              <Select
                id={sortId}
                value={browse.sort}
                options={NOTE_SORT_OPTIONS}
                onValueChange={(value) => onChange({ ...browse, sort: value as NoteSort })}
              />
            </div>
          )}

          <fieldset>
            <legend className={`${sectionLabel} mb-1`}>Date</legend>
            <ul>
              {(["any", "7", "30"] as NoteDateRange[]).map((range) => (
                <li key={range}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name={`note-date-${isSheet ? "sheet" : "popover"}`}
                      checked={browse.date === range}
                      onChange={() => onChange({ ...browse, date: range })}
                      className={cn("size-5 accent-brand", focusRing)}
                    />
                    {range === "any" ? "Any time" : NOTE_DATE_LABELS[range]}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        </>
      )}
    </FilterPopover>
  );
}
