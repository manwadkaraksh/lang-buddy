"use client";
import "@/components/learn/learn.css";

import { useState } from "react";
import { Board } from "@/components/learn/board/Board";
import { Button } from "@/components/ui/button";
import { useBoardPlayback } from "@/hooks/use-board-playback";
import type { Board as BoardData } from "@/lib/content/board-schema";

/** One board with Back / Next and the same Replay / Show all controls as the lesson. `dark` forces the dark tokens for a side-by-side look. */
export function BoardPreview({ board, label, dark = false }: { board: BoardData; label: string; dark?: boolean }) {
  const [upto, setUpto] = useState(0);
  const playback = useBoardPlayback(upto);
  return (
    <div className={dark ? "dark space-y-3 rounded-lg bg-background p-3 text-foreground" : "space-y-3 rounded-lg bg-background p-3 text-foreground"}>
      <Board board={board} upto={upto} playback={playback} label={label} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" disabled={upto === 0} onClick={() => setUpto(upto - 1)}>Back</Button>
        <Button type="button" variant="outline" disabled={upto === board.moves.length} onClick={() => setUpto(upto + 1)}>Next move</Button>
        <Button type="button" variant="outline" disabled={!playback.canReplay} onClick={playback.replay}>Replay move</Button>
        <Button type="button" variant="outline" aria-pressed={playback.showAll} onClick={playback.toggleShowAll}>{playback.showAll ? "Show this move" : "Show all"}</Button>
        <span className="text-sm text-ink-2">{upto} of {board.moves.length}</span>
      </div>
    </div>
  );
}
