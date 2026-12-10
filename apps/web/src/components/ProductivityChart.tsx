import { Flame } from "lucide-react";
import type { ProductivityStats } from "../types";

/** Short label for a "YYYY-MM-DD" date, e.g. "Dec 8". */
function shortDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

interface ProductivityChartProps {
  stats: ProductivityStats | null;
}

/**
 * "Last 14 days" bar chart, hand-rolled divs (no chart library): one bar
 * per day, height by completions, today highlighted. The streak sits next
 * to the title. Empty state until the first task is completed.
 */
export function ProductivityChart({ stats }: ProductivityChartProps) {
  if (!stats) return null;
  const max = Math.max(1, ...stats.days.map((d) => d.completed));
  const first = stats.days[0];
  const last = stats.days[stats.days.length - 1];

  return (
    <section className="card productivity-chart" aria-label="Productivity, last 14 days">
      <div className="productivity-header">
        <h2>Last 14 days</h2>
        {stats.streak > 0 ? (
          <span className="streak-badge" aria-label={`${stats.streak}-day streak`}>
            <Flame size={12} />
            {stats.streak}-day streak
          </span>
        ) : null}
      </div>
      {stats.totalCompleted === 0 ? (
        <p className="productivity-empty">
          Complete a task to start your chart — finished tasks show up here day by day.
        </p>
      ) : (
        <>
          <div className="chart-bars" role="img" aria-label={`Completed tasks per day, ${stats.totalCompleted} total in the last 14 days`}>
            {stats.days.map((day, index) => {
              const isToday = index === stats.days.length - 1;
              return (
                <div key={day.date} className="chart-bar-col">
                  <span className="chart-bar-value" aria-hidden="true">
                    {day.completed > 0 ? day.completed : ""}
                  </span>
                  <div
                    className={`chart-bar${isToday ? " chart-bar-today" : ""}${day.completed === 0 ? " chart-bar-empty" : ""}`}
                    style={{ height: `${Math.max(day.completed === 0 ? 4 : 12, (day.completed / max) * 100)}%` }}
                    title={`${shortDate(day.date)}: ${day.completed} completed`}
                  />
                  <span className="chart-bar-date" aria-hidden="true">
                    {isToday ? "Today" : ""}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="chart-axis">
            {first ? shortDate(first.date) : ""} — {last ? shortDate(last.date) : ""} ·{" "}
            {stats.totalCompleted} completed in the last 14 days
          </p>
        </>
      )}
    </section>
  );
}
