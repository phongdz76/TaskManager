import React, { useMemo, useState } from "react";
import moment from "moment";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ProjectCalendarView({ tasks = [], onOpenTask }) {
  const [currentMonth, setCurrentMonth] = useState(() =>
    moment().startOf("month"),
  );

  const days = useMemo(() => {
    const start = currentMonth.clone().startOf("month").startOf("week");
    const end = currentMonth.clone().endOf("month").endOf("week");
    const list = [];
    const cursor = start.clone();
    while (cursor.isSameOrBefore(end, "day")) {
      list.push(cursor.clone());
      cursor.add(1, "day");
    }
    return list;
  }, [currentMonth]);

  const tasksByDay = useMemo(() => {
    const map = new Map();
    for (const t of tasks) {
      const targetDate = t.dueDate || t.startDate;
      if (!targetDate) continue;
      const key = moment(targetDate).format("YYYY-MM-DD");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(t);
    }
    return map;
  }, [tasks]);

  return (
    <div className="rounded-2xl bg-white dark:bg-slate-800 shadow-[0_2px_10px_rgba(0,0,0,0.04)] border border-gray-100 dark:border-slate-700 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-800 dark:text-gray-100">
          {currentMonth.format("MMMM YYYY")}
        </h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentMonth(moment().startOf("month"))}
            className="px-3 py-1.5 text-sm font-medium rounded-lg border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() =>
              setCurrentMonth((m) => m.clone().subtract(1, "month"))
            }
            className="p-2 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700"
            aria-label="Previous month"
          >
            <LuChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => setCurrentMonth((m) => m.clone().add(1, "month"))}
            className="p-2 rounded-lg border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700"
            aria-label="Next month"
          >
            <LuChevronRight />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200 dark:bg-slate-700 rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="bg-gray-50 dark:bg-slate-900/70 py-2 text-center text-xs font-semibold uppercase text-gray-500 dark:text-gray-400"
          >
            {day}
          </div>
        ))}

        {days.map((day) => {
          const key = day.format("YYYY-MM-DD");
          const dayTasks = tasksByDay.get(key) || [];
          const isCurrentMonth = day.month() === currentMonth.month();
          const isToday = day.isSame(moment(), "day");

          return (
            <div
              key={key}
              className={`min-h-24 p-2 bg-white dark:bg-slate-800 ${
                !isCurrentMonth ? "opacity-45" : ""
              }`}
            >
              <div className="flex justify-end mb-1">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                    isToday
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  {day.date()}
                </span>
              </div>
              <div className="space-y-1">
                {dayTasks.slice(0, 3).map((t) => (
                  <button
                    key={t._id}
                    type="button"
                    onClick={() => onOpenTask(t._id)}
                    className="w-full text-left px-2 py-1 rounded-md text-xs font-medium bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 hover:bg-blue-100 truncate block"
                    title={`${t.issueKey || ""} ${t.title}`}
                  >
                    {t.issueKey ? `${t.issueKey} ` : ""}
                    {t.title}
                  </button>
                ))}
                {dayTasks.length > 3 && (
                  <p className="text-xs text-gray-400 px-1">
                    +{dayTasks.length - 3} more
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
