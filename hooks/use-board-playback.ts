"use client";

import { useState } from "react";

/**
 * Which board move is being drawn, and the Replay / Show all / tap-to-finish controls around it.
 * `upto` is how many board moves are in force. When it grows by exactly one, that move animates;
 * any other change (Back, a jump) just shows the result.
 */
export function useBoardPlayback(upto: number) {
  const [prev, setPrev] = useState(upto);
  const [live, setLive] = useState<number | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [showAll, setShowAll] = useState(false);

  // Adjusting state while rendering (instead of in an effect) means the board never flashes the finished move first.
  if (upto !== prev) {
    setPrev(upto);
    setLive(upto === prev + 1 ? upto - 1 : null);
    setShowAll(false);
  }

  return {
    live: showAll ? null : live,
    replayKey,
    showAll,
    canReplay: upto > 0,
    replay: () => {
      setShowAll(false);
      setLive(upto - 1);
      setReplayKey((key) => key + 1);
    },
    finish: () => setLive(null),
    toggleShowAll: () => setShowAll((value) => !value),
  };
}

export type BoardPlayback = ReturnType<typeof useBoardPlayback>;
