import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function SubjectCalendar({ records = [] }) {
  const [current, setCurrent] = useState(new Date());

  // Map: 'YYYY-MM-DD' -> status (absent > late > present)
  const dateMap = useMemo(() => {
    const m = {};
    const priority = { absent: 3, late: 2, present: 1 };
    records.forEach((r) => {
      if (!m[r.date] || priority[r.status] > priority[m[r.date]]) {
        m[r.date] = r.status;
      }
    });
    return m;
  }, [records]);

  const year = current.getFullYear();
  const month = current.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = current.toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });

  const prev = () => setCurrent(new Date(year, month - 1, 1));
  const next = () => setCurrent(new Date(year, month + 1, 1));

  const statusClass = (status) => {
    if (status === 'present')
      return 'bg-emerald-500/25 text-emerald-300 border-emerald-500/50';
    if (status === 'absent')
      return 'bg-rose-500/25 text-rose-300 border-rose-500/50';
    if (status === 'late')
      return 'bg-amber-500/25 text-amber-300 border-amber-500/50';
    return 'bg-dark-700/30 text-slate-500 border-transparent';
  };

  // Highlight today
  const today = new Date();
  const isToday = (day) =>
    today.getFullYear() === year &&
    today.getMonth() === month &&
    today.getDate() === day;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          onClick={prev}
          className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 transition"
          aria-label="Previous month"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <h4 className="text-sm font-semibold text-white">{monthName}</h4>
        <button
          onClick={next}
          className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 transition"
          aria-label="Next month"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1.5 mb-1.5">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div
            key={i}
            className="text-center text-[10px] text-slate-500 font-semibold py-1"
          >
            {d}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: firstDay }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(
            day
          ).padStart(2, '0')}`;
          const status = dateMap[dateKey];
          return (
            <div
              key={day}
              title={status ? `${dateKey}: ${status}` : dateKey}
              className={`aspect-square rounded-md border flex items-center justify-center text-[11px] font-medium transition-all hover:scale-105 ${statusClass(
                status
              )} ${isToday(day) ? 'ring-2 ring-primary-500 ring-offset-1 ring-offset-dark-800' : ''}`}
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3 mt-4 text-[10px]">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-emerald-500/25 border border-emerald-500/50" />
          <span className="text-slate-400">Present</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-500/25 border border-amber-500/50" />
          <span className="text-slate-400">Late</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-rose-500/25 border border-rose-500/50" />
          <span className="text-slate-400">Absent</span>
        </div>
      </div>
    </div>
  );
}