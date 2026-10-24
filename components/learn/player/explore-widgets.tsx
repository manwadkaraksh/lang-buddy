import type { ComponentType } from "react";
import type { Step } from "@/lib/content/schema";
import type { PlayerContext } from "./player-types";
import { ItemsWidget } from "./widgets/ItemsWidget";
import { MapWidget } from "./widgets/MapWidget";
import { TableWidget } from "./widgets/TableWidget";
import { TimeSliderWidget } from "./widgets/TimeSliderWidget";

export type ExploreBodyData = Extract<Step, { type: "explore" }>["body"];
export type WidgetProps<K extends ExploreBodyData["widget"]> = {
  body: Extract<ExploreBodyData, { widget: K }>;
  stepId: string;
  ctx: PlayerContext;
  /** The step's "Good to know" text. Widgets in WIDGETS_WITH_OWN_FACT place it themselves, next to what it explains. */
  fact?: string;
};

/** The slider and the map are two-part layouts, so they show the fact inside their second part. */
export const WIDGETS_WITH_OWN_FACT: readonly ExploreBodyData["widget"][] = ["timeSlider", "map"];

/** Widgets that sit in two columns from tablet width, so the step needs more room than a reading column. */
export const WIDE_WIDGETS: readonly ExploreBodyData["widget"][] = ["timeSlider", "map"];

// Adding a widget to the schema without a component is a type error.
export const EXPLORE_WIDGETS: { [K in ExploreBodyData["widget"]]: ComponentType<WidgetProps<K>> } = {
  items: ItemsWidget,
  table: TableWidget,
  timeSlider: TimeSliderWidget,
  map: MapWidget,
};
