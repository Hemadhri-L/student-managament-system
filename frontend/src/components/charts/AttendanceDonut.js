import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = {
  present: '#10b981',
  late: '#f59e0b',
  absent: '#ef4444',
  paid: '#10b981',
  partial: '#f59e0b',
  unpaid: '#ef4444',
};

export default function AttendanceDonut({ data, height = 280, centerLabel }) {
  const total = data.reduce((s, d) => s + Number(d.value || 0), 0);

  if (total === 0) {
    return (
      <div className="flex items-center justify-center text-slate-500 text-sm" style={{ height }}>
        No data available
      </div>
    );
  }

  return (
    <div className="relative w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius="55%"
            outerRadius="80%"
            paddingAngle={2}
            stroke="none"
          >
            {data.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.color || COLORS[entry.key] || '#6366f1'}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 8,
              color: '#fff',
            }}
            formatter={(v, n) => [`${v} (${((v / total) * 100).toFixed(1)}%)`, n]}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            wrapperStyle={{ color: '#cbd5e1', fontSize: 12 }}
          />
        </PieChart>
      </ResponsiveContainer>
      {centerLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none -mt-6">
          <p className="text-2xl sm:text-3xl font-bold text-white">{centerLabel.value}</p>
          <p className="text-xs text-slate-400 mt-1">{centerLabel.label}</p>
        </div>
      )}
    </div>
  );
}