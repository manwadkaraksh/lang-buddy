import type { ComponentType } from "react";
import type { Scene } from "@/lib/content/schema";
import type { z } from "zod";
import { GenericScene } from "./GenericScene";
import { KitchenScene } from "./KitchenScene";
import { OfficeScene } from "./OfficeScene";
import { StairwellScene } from "./StairwellScene";

export type SceneName = z.infer<typeof Scene>;

// Every scene name in the schema has an entry. To add artwork for one, write its file and put it here:
// until then it shows the plain room.
export const SCENE_COMPONENTS: Record<SceneName, ComponentType> = {
  kitchen: KitchenScene,
  stairwell: StairwellScene,
  office: OfficeScene,
  spaeti: GenericScene,
  street: GenericScene,
  ubahn: GenericScene,
  bakery: GenericScene,
  cafe: GenericScene,
  "waiting-room": GenericScene,
  park: GenericScene,
};

/** The scenes that have their own artwork, for /dev/visuals. */
export const BUILT_SCENES: SceneName[] = ["kitchen", "stairwell", "office"];
