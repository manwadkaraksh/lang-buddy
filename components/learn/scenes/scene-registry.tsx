import type { ComponentType } from "react";
import type { Scene } from "@/lib/content/schema";
import type { z } from "zod";
import { CafeScene } from "./CafeScene";
import { GenericScene } from "./GenericScene";
import { KitchenScene } from "./KitchenScene";
import { BakeryScene } from "./BakeryScene";
import { OfficeScene } from "./OfficeScene";
import { ParkScene } from "./ParkScene";
import { SpaetiScene } from "./SpaetiScene";
import { StreetScene } from "./StreetScene";
import { StairwellScene } from "./StairwellScene";
import { WaitingRoomScene } from "./WaitingRoomScene";

export type SceneName = z.infer<typeof Scene>;

// Every scene name in the schema has an entry. To add artwork for one, write its file and put it here:
// until then it shows the plain room.
export const SCENE_COMPONENTS: Record<SceneName, ComponentType> = {
  kitchen: KitchenScene,
  stairwell: StairwellScene,
  office: OfficeScene,
  spaeti: SpaetiScene,
  street: StreetScene,
  ubahn: GenericScene,
  bakery: BakeryScene,
  cafe: CafeScene,
  "waiting-room": WaitingRoomScene,
  park: ParkScene,
};

/** The scenes that have their own artwork, for /dev/visuals. */
export const BUILT_SCENES: SceneName[] = ["kitchen", "stairwell", "office", "spaeti", "park", "waiting-room", "cafe", "street", "bakery"];
