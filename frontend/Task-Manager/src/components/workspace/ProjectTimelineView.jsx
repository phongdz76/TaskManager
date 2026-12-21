import React, { useMemo, useState } from "react";
import moment from "moment";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

const STATUS_BAR = {
  Pending: "bg-amber-500",
  "In-Progress": "bg-blue-600",
  Completed: "bg-emerald-500",
};

export default function ProjectTimelineView({ tasks = [], onOpenTask }) {
  const [month, setMonth] = useState(() => moment().startOf("month"));

  const daysInMonth = month.daysInMonth();
  const monthStart = month.clone().startOf("month");
  const monthEnd = month.clone().endOf("month");

  const scheduledTasks = useMemo(
    () => tasks.filter((t) => t.startDate || t.dueDate),
    [tasks],
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
          Timeline — {month.format("MMMM YYYY")}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMonth((m) => m.clone().subtract(1, "month"))}
            className="p-2 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700"
            aria-label="Previous month"
          >
            <LuChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => setMonth((m) => m.clone().add(1, "month"))}
            className="p-2 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700"
            aria-label="Next month"
          >
            <LuChevronRight />
          </button>
        </div>
      </div>

      {scheduledTasks.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-8">
          Add start or due dates to issues to see them on the timeline.
        </p>
      ) : (
        <div className="space-y-3 overflow-x-auto">
          {scheduledTasks.map((task) => {
            const start = moment(task.startDate || task.dueDate).startOf("day");
            const end = moment(task.dueDate || task.startDate).endOf("day");
            const clampedStart = moment.max(start, monthStart);
            const clampedEnd = moment.min(end, monthEnd);
            const visible = clampedStart.isSameOrBefore(clampedEnd);

            const leftPct = visible
              ? ((clampedStart.date() - 1) / daysInMonth) * 100
              : 0;
            const widthPct = visible
              ? Math.max(
                  ((clampedEnd.date() - clampedStart.date() + 1) /
                    daysInMonth) *
                    100,
                  5,
                )
              : 0;

            return (
              <div
                key={task._id}
                className="grid grid-cols-12 items-center gap-3 py-1.5 border-b border-gray-100 dark:border-slate-700/70"
              >
                <button
                  type="button"
                  onClick={() => onOpenTask(task._id)}
                  className="col-span-4 text-left text-sm font-medium text-gray-800 dark:text-gray-100 hover:text-blue-600 truncate"
                >
                  {task.issueKey && (
                    <span className="text-blue-600 dark:text-blue-400 font-semibold mr-1.5">
                      {task.issueKey}
                    </span>
                  )}
                  {task.title}
                </button>
                <div className="col-span-8 relative h-7 bg-gray-100 dark:bg-slate-900/60 rounded-lg overflow-hidden">
                  {visible ? (
                    <button
                      type="button"
                      onClick={() => onOpenTask(task._id)}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`absolute top-1 bottom-1 rounded-md px-2 text-xs font-medium text-white truncate text-left transition hover:opacity-90 ${
                        STATUS_BAR[task.status] || "bg-blue-600"
                      }`}
                      title={`${start.format("MMM D")} - ${end.format("MMM D")}`}
                    >
                      {start.format("MMM D")} – {end.format("MMM D")}
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400 px-2 leading-7">
                      Outside {month.format("MMM")}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
