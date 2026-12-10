import { Circle, CircleCheck, ClockAlert, ListChecks } from "lucide-react";
import type { TaskStats } from "../stats";

interface StatsBarProps {
  stats: TaskStats;
}

/** Small progress overview: totals and the completion bar. The numbers
 *  appear once here — the bar shows the share, no sentence repeats it. */
export function StatsBar({ stats }: StatsBarProps) {
  return (
    <section className="card stats-bar" aria-label="Task statistics">
      <div className="stats-numbers">
        <div className="stat stat-total">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">
            <ListChecks size={13} />
            total
          </span>
        </div>
        <div className="stat stat-done">
          <span className="stat-value">{stats.done}</span>
          <span className="stat-label">
            <CircleCheck size={13} />
            done
          </span>
        </div>
        <div className="stat stat-open">
          <span className="stat-value">{stats.open}</span>
          <span className="stat-label">
            <Circle size={13} />
            to do
          </span>
        </div>
        {stats.overdue > 0 ? (
          <div className="stat stat-overdue">
            <span className="stat-value">{stats.overdue}</span>
            <span className="stat-label">
              <ClockAlert size={13} />
              overdue
            </span>
          </div>
        ) : null}
      </div>
      <div className="stats-progress">
        <div
          className="stats-progress-fill"
          style={{ width: `${stats.completionPct}%` }}
          role="progressbar"
          aria-valuenow={stats.completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${stats.completionPct}% of tasks done`}
        />
      </div>
    </section>
  );
}
