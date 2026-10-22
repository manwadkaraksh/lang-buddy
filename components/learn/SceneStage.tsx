import { Avatar } from "./Avatar";
import { Backdrop, type TimeName } from "./Backdrop";
import type { AvatarWho, Mood } from "./avatar/avatar-types";
import type { SceneName } from "./scenes/scene-registry";

export type StageSpeaker = {
  who: AvatarWho | "extra";
  /** A walk-on's name and generic face (who is "extra"). */
  name?: string;
  look?: number;
  mood: Mood;
  /** Seconds until their reaction plays: when their first bubble pops in. */
  delay: number;
};

/** The backdrop for a moment with its speakers standing on the floor and the place badge on top. */
export function SceneStage({ scene, time, place, speakers }: { scene: SceneName; time: TimeName; place: string; speakers: StageSpeaker[] }) {
  return (
    <div className="relative aspect-[5/3] w-full overflow-hidden rounded-lg border border-line">
      <Backdrop scene={scene} time={time} className="absolute inset-0" />
      <p className="absolute left-3 top-3 rounded-full bg-surface px-3 py-1 text-sm font-semibold">{place}</p>
      <ul className="absolute inset-x-0 bottom-0 flex items-end justify-around px-3 pb-2">
        {speakers.map((speaker) => (
          <li key={speaker.who === "extra" ? `extra:${speaker.name}` : speaker.who}>
            <Avatar who={speaker.who} look={speaker.look} name={speaker.name} mood={speaker.mood} size={88} reactionDelay={speaker.delay} />
          </li>
        ))}
      </ul>
    </div>
  );
}
