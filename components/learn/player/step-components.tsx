import type { ComponentType } from "react";
import type { Step } from "@/lib/content/schema";
import type { StepProps } from "./player-types";
import { CastStep } from "./steps/CastStep";
import { DialogueStep } from "./steps/DialogueStep";
import { ExerciseStep } from "./steps/ExerciseStep";
import { ExploreStep } from "./steps/ExploreStep";
import { FactStep } from "./steps/FactStep";
import { FlipCardsStep } from "./steps/FlipCardsStep";
import { MistakesStep } from "./steps/MistakesStep";
import { PracticeStep } from "./steps/PracticeStep";
import { QuizStep } from "./steps/QuizStep";
import { WalkthroughStep } from "./steps/WalkthroughStep";
import { YourTurnStep } from "./steps/YourTurnStep";

// Adding a step type to the schema without a component is a type error.
export const STEP_COMPONENTS: { [K in Step["type"]]: ComponentType<StepProps<K>> } = {
  cast: CastStep,
  dialogue: DialogueStep,
  explore: ExploreStep,
  flipCards: FlipCardsStep,
  mistakes: MistakesStep,
  fact: FactStep,
  quiz: QuizStep,
  practice: PracticeStep,
  walkthrough: WalkthroughStep,
  exercise: ExerciseStep,
  yourTurn: YourTurnStep,
};
