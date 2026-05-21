import { useEffect, useState } from 'react';
import { TrendingUp, Award } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import API from '../../api/axios';
import Loader from '../../components/Loader';
import StatCard from '../../components/StatCard';
import { getSocket } from '../../socket/socket';

export default function MyMarks() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await API.get('/marks/student/me');
      setData(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const socket = getSocket();
    if (!socket) return;
    socket.on('marks:updated', load);
    socket.on('marks:published', load);
    return () => {
      socket.off('marks:updated', load);
      socket.off('marks:published', load);
    };
  }, []);

  if (loading || !data) return <Loader />;

  const chartData = data.marks.map((m) => ({
    name: m.code,
    total: Number(m.internal_marks) + Number(m.external_marks),
  }));

  const barColor = (val) => {
    if (val >= 75) return '#10b981';
    if (val >= 50) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">My Marks</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        <StatCard title="GPA" value={data.gpa || '0.0'} icon={Award} color="primary" />
        <StatCard
          title="Average %"
          value={`${data.averagePercentage || 0}%`}
          icon={TrendingUp}
          color="green"
          delay={0.1}
        />
        <StatCard
          title="Subjects"
          value={data.marks.length}
          icon={Award}
          color="blue"
          delay={0.2}
        />
      </div>

      {data.marks.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-slate-400">No marks published yet. Check back later.</p>
        </div>
      ) : (
        <>
          <div className="card p-4 sm:p-6">
            <h3 className="text-lg font-semibold text-white mb-4">Performance Overview</h3>
            <div className="overflow-x-auto w-full">
              <div style={{ minWidth: Math.max(chartData.length * 80, 320), height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                    <XAxis dataKey="name" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#94a3b8" domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: 8,
                        color: '#fff',
                      }}
                    />
                    <Bar dataKey="total" radius={[8, 8, 0, 0]} maxBarSize={40}>
                      {chartData.map((entry, i) => (
                        <Cell key={i} fill={barColor(entry.total)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="p-4 sm:p-6 pb-0">
              <h3 className="text-lg font-semibold text-white mb-2">Subject Breakdown</h3>
            </div>
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left min-w-[700px]">
                <thead>
                  <tr className="text-slate-400 text-sm border-b border-white/10">
                    <th className="py-3 px-4">Subject</th>
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4 text-center">Credits</th>
                    <th className="py-3 px-4 text-center">Internal</th>
                    <th className="py-3 px-4 text-center">External</th>
                    <th className="py-3 px-4 text-center">Total</th>
                    <th className="py-3 px-4">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {data.marks.map((m) => {
                    const total = Number(m.internal_marks) + Number(m.external_marks);
                    const grade =
                      total >= 90 ? 'A+' :
                      total >= 80 ? 'A' :
                      total >= 70 ? 'B' :
                      total >= 60 ? 'C' :
                      total >= 50 ? 'D' : 'F';
                    return (
                      <tr key={m.id} className="border-b border-white/5 hover:bg-white/5">
                        <td className="py-3 px-4 text-white font-medium">{m.subject_name}</td>
                        <td className="py-3 px-4 font-mono text-primary-300">{m.code}</td>
                        <td className="py-3 px-4 text-slate-300 text-center">{m.credits}</td>
                        <td className="py-3 px-4 text-slate-300 text-center">{m.internal_marks} / 40</td>
                        <td className="py-3 px-4 text-slate-300 text-center">{m.external_marks} / 60</td>
                        <td className="py-3 px-4 font-bold text-emerald-400 text-center">{total} / 100</td>
                        <td className="py-3 px-4">
                          <span className={`badge border ${
                            grade === 'F'
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                          }`}>
                            {grade}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}