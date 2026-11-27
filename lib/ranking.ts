export type Score = { id: string; username: string; points: number; response_ms: number };

export function rankScores<T extends Score>(scores: T[]): (T & { position: number })[] {
  return [...scores]
    .sort(
      (a, b) =>
        b.points - a.points ||
        a.response_ms - b.response_ms ||
        (BigInt(a.id) < BigInt(b.id) ? -1 : BigInt(a.id) > BigInt(b.id) ? 1 : 0),
    )
    .map((row, index) => ({ ...row, position: index + 1 }));
}
