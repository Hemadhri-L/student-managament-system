import { useEffect, useState, useMemo } from 'react';
import {
  AlertTriangle,
  TrendingUp,
  Calendar as CalIcon,
  BookOpen,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';
import API from '../../api/axios';
import Loader from '../../components/Loader';
import StatCard from '../../components/StatCard';
import ChartCard from '../../components/charts/ChartCard';
import AttendanceDonut from '../../components/charts/AttendanceDonut';
import SubjectBarChart from '../../components/charts/SubjectBarChart';
import MonthlyTrendChart from '../../components/charts/MonthlyTrendChart';
import SubjectCalendar from '../../components/charts/SubjectCalendar';
import { getSocket } from '../../socket/socket';

export default function MyAttendance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSubject, setActiveSubject] = useState('all');

  const load = async () => {
    try {
      const { data } = await API.get('/attendance/student/me/full');
      setData(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const socket = getSocket();
    if (!socket) return;
    socket.on('attendance:updated', load);
    return () => socket.off('attendance:updated', load);
  }, []);

  // Overall donut data
  const overallDonut = useMemo(() => {
    if (!data) return [];
    return [
      { key: 'present', name: 'Present', value: data.totals.present, color: '#10b981' },
      { key: 'late', name: 'Late', value: data.totals.late, color: '#f59e0b' },
      { key: 'absent', name: 'Absent', value: data.totals.absent, color: '#ef4444' },
    ];
  }, [data]);

  // Subject bar chart data
  const subjectBars = useMemo(() => {
    if (!data) return [];
    return data.subjects.map((s) => ({
      label: s.subject_code || s.subject_name,
      value: s.percentage,
    }));
  }, [data]);

  if (loading || !data) return <Loader />;

  const lowOverall = data.overall < 75 && data.totals.total > 0;
  const visibleSubjects =
    activeSubject === 'all'
      ? data.subjects
      : data.subjects.filter((s) => String(s.subject_id) === String(activeSubject));

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-white">My Attendance</h1>
          <p className="text-slate-400 mt-1 text-sm">
            Weighted system: Present = 1, Late = 0.5, Absent = 0
          </p>
        </div>
        <div
          className={`badge text-sm px-4 py-2 border ${
            lowOverall
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
          }`}
        >
          Overall: {data.overall}%
        </div>
      </div>

      {/* Low Attendance Warning */}
      {lowOverall && (
        <div className="card border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row items-start gap-3 sm:gap-4 p-4 sm:p-5">
          <AlertTriangle className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-rose-300 font-semibold">Low Attendance Warning</p>
            <p className="text-rose-200/80 text-sm">
              Your overall attendance is <strong>{data.overall}%</strong>. Minimum
              required is 75%. Please attend classes regularly.
            </p>
          </div>
        </div>
      )}

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Classes"
          value={data.totals.total}
          icon={CalIcon}
          color="primary"
        />
        <StatCard
          title="Present"
          value={data.totals.present}
          icon={CheckCircle}
          color="green"
          delay={0.05}
        />
        <StatCard
          title="Late"
          value={data.totals.late}
          icon={Clock}
          color="yellow"
          delay={0.1}
        />
        <StatCard
          title="Absent"
          value={data.totals.absent}
          icon={XCircle}
          color="red"
          delay={0.15}
        />
      </div>

      {/* Overall overview charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Overall Distribution" icon={CalIcon}>
          <AttendanceDonut
            data={overallDonut}
            height={280}
            centerLabel={{ value: `${data.overall}%`, label: 'Weighted Avg' }}
          />
        </ChartCard>

        <ChartCard title="Subject-wise Attendance" icon={BookOpen}>
          <SubjectBarChart data={subjectBars} height={300} />
        </ChartCard>
      </div>

      {/* Subject filter */}
      {data.subjects.length > 0 && (
        <div className="card p-4 sm:p-5">
          <div className="flex items-center gap-2 flex-wrap sm:gap-3">
            <span className="text-sm font-semibold text-slate-400 mr-1 sm:mr-2">Filter:</span>
            <button
              onClick={() => setActiveSubject('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                activeSubject === 'all'
                  ? 'bg-primary-500/20 text-primary-300 border-primary-500/40 shadow-xs'
                  : 'bg-dark-700/60 text-slate-400 border-transparent hover:bg-dark-600 hover:text-white'
              }`}
            >
              All Subjects
            </button>
            {data.subjects.map((s) => (
              <button
                key={s.subject_id}
                onClick={() => setActiveSubject(s.subject_id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
                  String(activeSubject) === String(s.subject_id)
                    ? 'bg-primary-500/20 text-primary-300 border-primary-500/40 shadow-xs'
                    : 'bg-dark-700/60 text-slate-400 border-transparent hover:bg-dark-600 hover:text-white'
                }`}
              >
                {s.subject_code || s.subject_name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Per-subject detailed sections */}
      {visibleSubjects.length === 0 ? (
        <div className="card text-center py-12">
          <CalIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400">No attendance records yet</p>
        </div>
      ) : (
        visibleSubjects.map((subject) => (
          <SubjectSection key={subject.subject_id} subject={subject} />
        ))
      )}
    </div>
  );
}

/* =========================================================
   SubjectSection — calendar + trend + stats per subject
   ========================================================= */
function SubjectSection({ subject }) {
  const low = subject.percentage < 75 && subject.totals.total > 0;

  const donutData = [
    { key: 'present', name: 'Present', value: subject.totals.present, color: '#10b981' },
    { key: 'late', name: 'Late', value: subject.totals.late, color: '#f59e0b' },
    { key: 'absent', name: 'Absent', value: subject.totals.absent, color: '#ef4444' },
  ];

  return (
    <div className="glass p-4 sm:p-6 space-y-5 rounded-2xl">
      {/* Subject header */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-4 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="p-2 sm:p-2.5 rounded-xl bg-primary-500/20 border border-primary-500/30 flex-shrink-0">
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-primary-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base sm:text-lg font-bold text-white truncate">{subject.subject_name}</h3>
            <p className="text-xs text-primary-300 font-mono">
              {subject.subject_code}
            </p>
          </div>
        </div>
        <div
          className={`badge text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 border font-semibold ${
            low
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
          }`}
        >
          {subject.percentage}%
        </div>
      </div>

      {/* Warning */}
      {low && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
          <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-rose-300">
            Attendance below 75% — attend more classes to recover.
          </p>
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniStat label="Total" value={subject.totals.total} color="text-white" />
        <MiniStat
          label="Present"
          value={subject.totals.present}
          color="text-emerald-400"
        />
        <MiniStat
          label="Late"
          value={subject.totals.late}
          color="text-amber-400"
        />
        <MiniStat
          label="Absent"
          value={subject.totals.absent}
          color="text-rose-400"
        />
      </div>

      {/* Calendar + Trend + Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-dark-700/40 rounded-xl p-3 sm:p-4 border border-white/5">
          <p className="text-xs uppercase tracking-wide text-slate-400 mb-3 font-bold">
            Calendar
          </p>
          <SubjectCalendar records={subject.calendarRecords} />
        </div>

        <div className="bg-dark-700/40 rounded-xl p-3 sm:p-4 border border-white/5">
          <p className="text-xs uppercase tracking-wide text-slate-400 mb-3 font-bold flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-primary-400" /> Monthly Trend
          </p>
          <MonthlyTrendChart
            data={subject.monthlyTrend}
            height={220}
            color="#6366f1"
          />
        </div>

        <div className="bg-dark-700/40 rounded-xl p-3 sm:p-4 border border-white/5">
          <p className="text-xs uppercase tracking-wide text-slate-400 mb-3 font-bold">
            Distribution
          </p>
          <AttendanceDonut
            data={donutData}
            height={220}
            centerLabel={{ value: `${subject.percentage}%`, label: 'Weighted' }}
          />
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div className="bg-dark-700/30 rounded-xl p-2.5 sm:p-3 border border-white/5">
      <p className="text-[10px] uppercase tracking-wide text-slate-500 font-bold">
        {label}
      </p>
      <p className={`text-lg sm:text-xl font-bold mt-1 ${color}`}>{value}</p>
    </div>
  );
}