import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, LabelList } from 'recharts';

// Color by percentage threshold
const barColor = (v) => {
  if (v >= 85) return '#10b981';
  if (v >= 75) return '#22c55e';
  if (v >= 60) return '#f59e0b';
  return '#ef4444';
};

export default function SubjectBarChart({ data, height = 320 }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center text-slate-500 text-sm" style={{ height }}>
        No attendance recorded yet
      </div>
    );
  }

  // Make chart wider when many subjects (horizontal scroll)
  const minWidth = Math.max(data.length * 90, 320);

  return (
    <div className="w-full overflow-x-auto">
      <div style={{ minWidth, height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 16, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#94a3b8"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              interval={0}
              angle={-25}
              textAnchor="end"
              height={60}
            />
            <YAxis
              stroke="#94a3b8"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 11, fill: '#94a3b8' }}
            />
            <Tooltip
              cursor={{ fill: 'rgba(99,102,241,0.08)' }}
              contentStyle={{
                background: '#0f172a',
                border: '1px solid #334155',
                borderRadius: 8,
                color: '#fff',
              }}
              formatter={(v) => [`${v}%`, 'Attendance']}
            />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={48}>
              {data.map((d, i) => <Cell key={i} fill={barColor(d.value)} />)}
              <LabelList
                dataKey="value"
                position="top"
                fill="#e2e8f0"
                fontSize={11}
                formatter={(v) => `${v}%`}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}