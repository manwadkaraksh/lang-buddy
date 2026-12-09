import type { Lesson, Line } from "./schema";
import { writtenSpeakers } from "./written";

type CastSpeaker = Exclude<Line["who"], "narrator" | "extra">;

/** The cast members who speak in a lesson, in order of first appearance. The narrator and walk-ons are left out. */
export function lessonSpeakers(lesson: Lesson): CastSpeaker[] {
  const order: Line["who"][] = [];
  const add = (who: Line["who"] | undefined) => {
    if (who && !order.includes(who)) order.push(who);
  };
  for (const step of lesson.steps) {
    if (step.type === "dialogue") {
      step.moments.forEach((moment) => {
        moment.lines.forEach((line) => add(line.who));
        if (moment.written) writtenSpeakers(moment.written).forEach((speaker) => add(speaker.who as Line["who"]));
      });
    } else if (step.type === "mistakes") {
      step.items.forEach((item) => {
        add(item.said.who);
        add(item.reply.who);
      });
    } else if (step.type === "explore" && step.body.widget === "items") {
      step.body.items.forEach((item) => {
        add(item.who);
        add(item.line?.who);
      });
    } else if (step.type === "explore" && step.body.widget === "timeSlider") {
      add(step.body.who);
    } else if (step.type === "exercise" && step.source.kind === "listen") {
      step.source.lines.forEach((line) => add(line.who));
    } else if (step.type === "explore" && step.body.widget === "map") {
      step.body.pins.forEach((pin) => add(pin.line?.who));
    }
  }
  return order.filter((who): who is CastSpeaker => who !== "narrator" && who !== "extra");
}
