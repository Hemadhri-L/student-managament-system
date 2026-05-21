import { useEffect, useState, useMemo } from 'react';
import {
  Calendar,
  FileText,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  BookOpen,
} from 'lucide-react';
import API from '../../api/axios';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';
import ChartCard from '../../components/charts/ChartCard';
import SubjectBarChart from '../../components/charts/SubjectBarChart';
import AttendanceDonut from '../../components/charts/AttendanceDonut';
import { getSocket } from '../../socket/socket';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [att, setAtt] = useState(null);
  const [marks, setMarks] = useState(null);
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async () => {
    try {
      const [a, m, f] = await Promise.all([
        API.get('/attendance/student/me'),
        API.get('/marks/student/me'),
        API.get('/fees/me'),
      ]);
      setAtt(a.data);
      setMarks(m.data);
      setFees(f.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const socket = getSocket();
    if (!socket) return;
    socket.on('attendance:updated', loadAll);
    socket.on('marks:updated', loadAll);
    socket.on('marks:published', loadAll);
    socket.on('fees:updated', loadAll);
    return () => {
      socket.off('attendance:updated', loadAll);
      socket.off('marks:updated', loadAll);
      socket.off('marks:published', loadAll);
      socket.off('fees:updated', loadAll);
    };
  }, []);

  const subjectBars = useMemo(() => {
    if (!att) return [];
    return att.subjects.map((s) => ({
      label: s.subject_code || s.subject_name,
      value: s.percentage,
    }));
  }, [att]);

  const donutData = useMemo(() => {
    if (!att) return [];
    return [
      { key: 'present', name: 'Present', value: att.totals.present, color: '#10b981' },
      { key: 'late', name: 'Late', value: att.totals.late, color: '#f59e0b' },
      { key: 'absent', name: 'Absent', value: att.totals.absent, color: '#ef4444' },
    ];
  }, [att]);

  if (loading || !att || !marks) return <Loader />;

  const totalFees = fees.reduce((s, f) => s + Number(f.total_amount), 0);
  const paidFees = fees.reduce((s, f) => s + Number(f.paid_amount), 0);
  const pendingFees = Number((totalFees - paidFees).toFixed(2));

  const lowAttendance = att.overall < 75 && att.totals.total > 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-bold text-white">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-slate-400 mt-1">
          Real-time academic overview · Weighted attendance system
        </p>
      </div>

      {lowAttendance && (
        <div className="card border-rose-500/40 bg-rose-500/10 flex flex-col sm:flex-row items-start gap-3 sm:gap-4 p-4 sm:p-5">
          <AlertTriangle className="w-6 h-6 text-rose-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-rose-300 font-semibold">Low Attendance Warning</p>
            <p className="text-rose-200/80 text-sm">
              Your overall attendance is <strong>{att.overall}%</strong>. Minimum
              required is 75%.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Overall Attendance"
          value={`${att.overall}%`}
          icon={Calendar}
          color={lowAttendance ? 'red' : 'green'}
        />
        <StatCard
          title="GPA"
          value={marks.gpa || '0.0'}
          icon={TrendingUp}
          color="primary"
          delay={0.1}
        />
        <StatCard
          title="Subjects"
          value={att.subjects?.length || 0}
          icon={BookOpen}
          color="blue"
          delay={0.2}
        />
        <StatCard
          title="Pending Fees"
          value={`₹${pendingFees}`}
          icon={DollarSign}
          color={pendingFees > 0 ? 'yellow' : 'green'}
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ChartCard title="Attendance Distribution" icon={Calendar} className="lg:col-span-1">
          <AttendanceDonut
            data={donutData}
            height={280}
            centerLabel={{ value: `${att.overall}%`, label: 'Weighted' }}
          />
        </ChartCard>

        <ChartCard
          title="Subject-wise Attendance"
          icon={BookOpen}
          className="lg:col-span-2"
        >
          <SubjectBarChart data={subjectBars} height={300} />
        </ChartCard>
      </div>

      <ChartCard title="Latest Marks" icon={FileText}>
        {marks.marks?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {marks.marks.slice(0, 6).map((m) => {
              const total = Number(m.internal_marks) + Number(m.external_marks);
              return (
                <div
                  key={m.id}
                  className="p-4 bg-dark-700/40 border border-white/5 rounded-xl hover:border-primary-500/30 transition"
                >
                  <p className="text-white font-medium truncate">{m.subject_name}</p>
                  <p className="text-xs text-primary-300 font-mono mt-0.5">{m.code}</p>
                  <p className="text-2xl font-bold text-emerald-400 mt-3">
                    {total}
                    <span className="text-sm text-slate-500 font-normal"> / 100</span>
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-slate-500 text-sm text-center py-6">
            No marks published yet
          </p>
        )}
      </ChartCard>
    </div>
  );
}