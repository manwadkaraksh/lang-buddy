import { notFound } from "next/navigation";
import "@/components/learn/learn.css";
import { Avatar } from "@/components/learn/Avatar";
import { AVATAR_WHO, EXTRA_LOOK_COUNT, MOODS } from "@/components/learn/avatar/avatar-types";
import { Backdrop, type TimeName } from "@/components/learn/Backdrop";
import { BUILT_SCENES, SCENE_LABELS } from "@/components/learn/scenes/scene-registry";
import { PageContainer } from "@/components/PageContainer";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dev: visuals" };

const TIMES: TimeName[] = ["morning", "day", "evening", "night"];
const THEMES = [
  { name: "Light", className: "" },
  { name: "Dark", className: "dark" },
] as const;

/** Every character in every mood and every built scene at every time of day, in light and dark. Not available in production. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <PageContainer className="max-w-6xl space-y-10">
      <h1 className="text-title-lg">Visuals</h1>
      <div className="lb-player grid grid-cols-1 gap-6 lg:grid-cols-2" data-motion="on">
        {THEMES.map((theme) => (
          <section key={theme.name} aria-label={`${theme.name} mode`} className={cn(theme.className, "space-y-8 rounded-lg border border-line bg-background p-4 text-foreground")}>
            <h2 className="text-title">{theme.name} mode</h2>

            <div className="space-y-3">
              <h3 className="text-label uppercase text-ink-2">Characters × moods</h3>
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr>
                    <th scope="col" className="pb-2 text-sm font-semibold text-ink-2">
                      <span className="sr-only">Character</span>
                    </th>
                    {MOODS.map((mood) => (
                      <th key={mood} scope="col" className="pb-2 text-sm font-semibold text-ink-2">
                        {mood}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {AVATAR_WHO.map((who) => (
                    <tr key={who}>
                      <th scope="row" className="pr-2 text-sm font-semibold">
                        {who}
                      </th>
                      {MOODS.map((mood) => (
                        <td key={mood} className="py-1">
                          <Avatar who={who} mood={mood} size={64} />
                        </td>
                      ))}
                    </tr>
                  ))}
                  {Array.from({ length: EXTRA_LOOK_COUNT }, (_, look) => (
                    <tr key={`extra-${look}`}>
                      <th scope="row" className="pr-2 text-sm font-semibold">
                        extra {look}
                      </th>
                      {MOODS.map((mood) => (
                        <td key={mood} className="py-1">
                          <Avatar who="extra" look={look} name={`Extra ${look}`} mood={mood} size={64} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3">
              <h3 className="text-label uppercase text-ink-2">Scenes × times of day</h3>
              {BUILT_SCENES.map((scene) => (
                <div key={scene} className="space-y-2">
                  <p className="text-sm font-semibold">{SCENE_LABELS[scene]}</p>
                  <ul className="grid grid-cols-2 gap-2">
                    {TIMES.map((time) => (
                      <li key={time} className="space-y-1">
                        <Backdrop scene={scene} time={time} className="aspect-[5/3] w-full rounded-md border border-line" />
                        <p className="text-sm text-ink-2">{time}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageContainer>
  );
}
