import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

/** A plain room with a window, for scenes that have no artwork yet (spaeti, street, ubahn, bakery, cafe, waiting-room, park). */
export function GenericScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <SceneWindow x={158} y={34} w={84} h={80} />
    </g>
  );
}
