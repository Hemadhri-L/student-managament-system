import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Area, AreaChart } from 'recharts';

// Format YYYY-MM -> Mon YY
const formatMonth = (m) => {
  if (!m) return '';
  const [y, mo] = m.split('-');
  const date = new Date(Number(y), Number(mo) - 1, 1);
  return date.toLocaleString('default', { month: 'short', year: '2-digit' });
};

export default function MonthlyTrendChart({ data, height = 240, color = '#6366f1' }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center text-slate-500 text-sm" style={{ height }}>
        Not enough data for trend
      </div>
    );
  }

  const formatted = data.map((d) => ({ ...d, monthLabel: formatMonth(d.month) }));

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
          <defs>
            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis
            dataKey="monthLabel"
            stroke="#94a3b8"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
          />
          <YAxis
            stroke="#94a3b8"
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
          />
          <Tooltip
            contentStyle={{
              background: '#0f172a',
              border: '1px solid #334155',
              borderRadius: 8,
              color: '#fff',
            }}
            formatter={(v) => [`${v}%`, 'Attendance']}
          />
          <Area
            type="monotone"
            dataKey="percentage"
            stroke={color}
            strokeWidth={2.5}
            fill="url(#trendFill)"
            dot={{ r: 4, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 6 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}