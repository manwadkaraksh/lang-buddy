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
};

// Adding a widget to the schema without a component is a type error.
export const EXPLORE_WIDGETS: { [K in ExploreBodyData["widget"]]: ComponentType<WidgetProps<K>> } = {
  items: ItemsWidget,
  table: TableWidget,
  timeSlider: TimeSliderWidget,
  map: MapWidget,
};
