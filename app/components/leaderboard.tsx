'use client';
import { IconArrowsHorizontal, IconTrophyFilled } from '@tabler/icons-react';
import type { Standing } from '@/lib/types';

type Props = {
  rows: Standing[];
  playerCount: number;
  username: string;
};

export default function Leaderboard({ rows, playerCount, username }: Props) {
  return (
    <section className="card leaderboard">
      <div className="card-top">
        <h2>The leaderboard</h2>
        <span className="tag">All players</span>
      </div>
      <p className="muted">All {playerCount} players · Ranked by points</p>
      <p className="table-scroll-hint">
        <IconArrowsHorizontal size={16} aria-hidden="true" /> Swipe sideways to see every column
      </p>
      <div
        className="leaderboard-table-scroll"
        role="region"
        aria-label="Player leaderboard, scroll horizontally for all columns"
        tabIndex={0}
      >
        <table className="leaderboard-table">
          <caption>Player rankings and answer totals for this quiz</caption>
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Player</th>
              <th scope="col">Attempted</th>
              <th scope="col">Correct</th>
              <th scope="col">Incorrect</th>
              <th scope="col">Points</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row.id}>
                  <td className="rank-cell">
                    <span className="rank-award">
                      {row.position <= 3 && row.position >= 1 && (
                        <span
                          className={`rank-trophy rank-trophy-${row.position}`}
                          role="img"
                          aria-label={`${['Gold', 'Silver', 'Bronze'][row.position - 1]} trophy`}
                          title={`${['Gold', 'Silver', 'Bronze'][row.position - 1]} trophy`}
                        >
                          <IconTrophyFilled size={22} aria-hidden="true" />
                        </span>
                      )}
                      <span>{row.position}</span>
                    </span>
                  </td>
                  <th scope="row">
                    {row.username}
                    {row.username === username && <span className="table-you">You</span>}
                  </th>
                  <td>{row.attempted}</td>
                  <td className="correct-cell">{row.correct}</td>
                  <td className="incorrect-cell">{row.incorrect}</td>
                  <td className="points-cell">{row.points}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="empty-table">
                  No players yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="board-foot">
        <span className="live-dot" /> Updates automatically
      </div>
      <p className="fine">
        Counts update when questions close. Unanswered questions are not attempts. Equal points? Faster correct answers
        take the lead.
      </p>
    </section>
  );
}
