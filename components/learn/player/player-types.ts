import type { Dispatch, RefObject } from "react";
import type { Cast } from "@/lib/content/course-schema";
import type { PlayerAction, PlayerState } from "@/lib/content/player-reducer";
import type { Lesson, Line, Step } from "@/lib/content/schema";
import type { FollowingLesson } from "@/lib/learn/following-lesson";
import type { LessonNote } from "@/lib/learn/lesson-note";

/** What every step component gets from the player. */
export type PlayerContext = {
  lesson: Lesson;
  cast: Cast;
  state: PlayerState;
  dispatch: Dispatch<PlayerAction>;
  /** The step's main heading: the player moves focus here when the step changes. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Says something through the one polite live region (quiz feedback and similar). */
  announce: (message: string) => void;
  /** Who is speaking: a cast member's name, the narrator, or a walk-on's name from the line. */
  speakerLabel: (line: Line) => string;
  /** True when the lesson is saved to the learner's account (not in /dev/lessons). */
  persist: boolean;
  /** The highest quiz score saved for this lesson, if any. */
  bestScore: number | null;
  /** What comes after this lesson, for the Done screen (absent in /dev/lessons). */
  following: FollowingLesson | null;
  /** The lesson's curated note, for the Done screen (absent in /dev/lessons). */
  lessonNote: LessonNote | null;
};

export type StepProps<K extends Step["type"]> = { step: Extract<Step, { type: K }>; ctx: PlayerContext };
