import type { ComponentType } from "react";
import type { Scene } from "@/lib/content/schema";
import type { z } from "zod";
import { BedroomScene } from "./BedroomScene";
import { DepartmentStoreScene } from "./DepartmentStoreScene";
import { CafeScene } from "./CafeScene";
import { FleaMarketScene } from "./FleaMarketScene";
import { GasthausScene } from "./GasthausScene";
import { KitchenScene } from "./KitchenScene";
import { BakeryScene } from "./BakeryScene";
import { OfficeScene } from "./OfficeScene";
import { ParkScene } from "./ParkScene";
import { SpaetiScene } from "./SpaetiScene";
import { StreetScene } from "./StreetScene";
import { UbahnScene } from "./UbahnScene";
import { GymScene } from "./GymScene";
import { PharmacyScene } from "./PharmacyScene";
import { PostOfficeScene } from "./PostOfficeScene";
import { StationScene } from "./StationScene";
import { TaxiScene } from "./TaxiScene";
import { SupermarketScene } from "./SupermarketScene";
import { StairwellScene } from "./StairwellScene";
import { WaitingRoomScene } from "./WaitingRoomScene";
import { AmtScene } from "./AmtScene";
import { ChristmasMarketScene } from "./ChristmasMarketScene";
import { ClassroomScene } from "./ClassroomScene";
import { HairdresserScene } from "./HairdresserScene";
import { HospitalScene } from "./HospitalScene";
import { LivingRoomScene } from "./LivingRoomScene";
import { SeasideScene } from "./SeasideScene";

export type SceneName = z.infer<typeof Scene>;

// Every scene name in the schema needs an entry (the type requires it): write the artwork file, add the name
// to the schema and the registry, a label below and its colours in learn.css.
export const SCENE_COMPONENTS: Record<SceneName, ComponentType> = {
  kitchen: KitchenScene,
  stairwell: StairwellScene,
  office: OfficeScene,
  spaeti: SpaetiScene,
  street: StreetScene,
  ubahn: UbahnScene,
  bakery: BakeryScene,
  cafe: CafeScene,
  "waiting-room": WaitingRoomScene,
  park: ParkScene,
  gasthaus: GasthausScene,
  "flea-market": FleaMarketScene,
  bedroom: BedroomScene,
  supermarket: SupermarketScene,
  "department-store": DepartmentStoreScene,
  taxi: TaxiScene,
  pharmacy: PharmacyScene,
  gym: GymScene,
  "post-office": PostOfficeScene,
  station: StationScene,
  classroom: ClassroomScene,
  "living-room": LivingRoomScene,
  "christmas-market": ChristmasMarketScene,
  hairdresser: HairdresserScene,
  amt: AmtScene,
  seaside: SeasideScene,
  hospital: HospitalScene,
};

/** How each scene is written for people (German places keep their real spelling; the ids stay ASCII). Used on /dev/visuals. */
export const SCENE_LABELS: Record<SceneName, string> = {
  kitchen: "Kitchen",
  stairwell: "Stairwell",
  spaeti: "Späti",
  office: "Office",
  street: "Street",
  ubahn: "U-Bahn",
  bakery: "Bakery",
  cafe: "Café",
  "waiting-room": "Waiting room",
  park: "Park",
  gasthaus: "Gasthaus",
  "flea-market": "Flea market",
  bedroom: "Bedroom",
  supermarket: "Supermarket",
  "department-store": "Department store",
  taxi: "Taxi",
  pharmacy: "Pharmacy",
  gym: "Gym",
  "post-office": "Post office",
  station: "Station",
  classroom: "Classroom",
  "living-room": "Living room",
  "christmas-market": "Christmas market",
  hairdresser: "Hairdresser",
  amt: "Government office",
  seaside: "Seaside",
  hospital: "Hospital",
};

/** Where a scene is set. Indoors (enclosed, with or without windows) night comes through the window and the lights, and the room stays readable; outdoors (and open-sided places like the platform) the whole scene darkens. */
export const SCENE_SETTING: Record<SceneName, "indoor" | "outdoor"> = {
  kitchen: "indoor",
  stairwell: "indoor",
  office: "indoor",
  spaeti: "indoor",
  street: "outdoor",
  ubahn: "indoor",
  bakery: "indoor",
  cafe: "indoor",
  "waiting-room": "indoor",
  park: "outdoor",
  gasthaus: "indoor",
  "flea-market": "outdoor",
  bedroom: "indoor",
  supermarket: "indoor",
  "department-store": "indoor",
  taxi: "indoor",
  pharmacy: "indoor",
  gym: "indoor",
  "post-office": "indoor",
  station: "outdoor",
  classroom: "indoor",
  "living-room": "indoor",
  "christmas-market": "outdoor",
  hairdresser: "indoor",
  amt: "indoor",
  seaside: "outdoor",
  hospital: "indoor",
};

/** The scenes that have their own artwork, for /dev/visuals. */
export const BUILT_SCENES: SceneName[] = ["kitchen", "stairwell", "office", "spaeti", "park", "waiting-room", "cafe", "street", "bakery", "gasthaus", "flea-market", "ubahn", "bedroom", "supermarket", "department-store", "taxi", "pharmacy", "gym", "post-office", "station", "classroom", "living-room", "christmas-market", "hairdresser", "amt", "seaside", "hospital"];
