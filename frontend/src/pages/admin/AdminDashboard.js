import { useEffect, useState, useMemo } from 'react';
import {
  Users,
  GraduationCap,
  BookOpen,
  FileText,
  DollarSign,
  Bell,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import API from '../../api/axios';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';
import ChartCard from '../../components/charts/ChartCard';
import AttendanceDonut from '../../components/charts/AttendanceDonut';
import MonthlyTrendChart from '../../components/charts/MonthlyTrendChart';
import { getSocket } from '../../socket/socket';

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [attOverview, setAttOverview] = useState(null);

  const load = async () => {
    try {
      const [s, a] = await Promise.all([
        API.get('/users/dashboard-stats'),
        API.get('/attendance/admin/overview'),
      ]);
      setStats(s.data);
      setAttOverview(a.data);
    } catch (e) {
      console.error('Dashboard load error:', e);
    }
  };

  useEffect(() => {
    load();
    const socket = getSocket();
    if (!socket) return;
    socket.on('dashboard:refresh', load);
    return () => socket.off('dashboard:refresh', load);
  }, []);

  // Fees donut data
  const feesData = useMemo(() => {
    if (!stats) return [];
    return [
      { key: 'paid', name: 'Paid', value: stats.fees.paid, color: '#10b981' },
      { key: 'partial', name: 'Partial', value: stats.fees.partial, color: '#f59e0b' },
      { key: 'unpaid', name: 'Unpaid', value: stats.fees.unpaid, color: '#ef4444' },
    ];
  }, [stats]);

  // Attendance status donut data
  const attendanceData = useMemo(() => {
    if (!stats) return [];
    return [
      { key: 'present', name: 'Present', value: stats.attendance.present, color: '#10b981' },
      { key: 'late', name: 'Late', value: stats.attendance.late, color: '#f59e0b' },
      { key: 'absent', name: 'Absent', value: stats.attendance.absent, color: '#ef4444' },
    ];
  }, [stats]);

  if (!stats || !attOverview) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
        <p className="text-slate-400 mt-1">
          Real-time overview · Weighted attendance system
        </p>
      </div>

      {/* Top stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Total Students"
          value={stats.students}
          icon={Users}
          color="primary"
        />
        <StatCard
          title="Total Teachers"
          value={stats.teachers}
          icon={GraduationCap}
          color="blue"
          delay={0.1}
        />
        <StatCard
          title="Total Courses"
          value={stats.courses}
          icon={BookOpen}
          color="green"
          delay={0.2}
        />
        <StatCard
          title="Total Subjects"
          value={stats.subjects}
          icon={FileText}
          color="yellow"
          delay={0.3}
        />
      </div>

      {/* Secondary stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          title="Avg Attendance"
          value={`${stats.attendance.averagePercentage}%`}
          icon={Calendar}
          color={stats.attendance.averagePercentage < 75 ? 'red' : 'green'}
        />
        <StatCard
          title="Total Records"
          value={stats.attendance.total}
          icon={TrendingUp}
          color="primary"
          delay={0.1}
        />
        <StatCard
          title="Fees Collected"
          value={`₹${formatNumber(stats.fees.paidAmount)}`}
          icon={DollarSign}
          color="green"
          delay={0.2}
        />
        <StatCard
          title="Pending Fees"
          value={`₹${formatNumber(stats.fees.pendingAmount)}`}
          icon={DollarSign}
          color={stats.fees.pendingAmount > 0 ? 'yellow' : 'green'}
          delay={0.3}
        />
      </div>

      {/* Charts row 1 — Donuts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Fees Overview" icon={DollarSign}>
          <AttendanceDonut
            data={feesData}
            height={300}
            centerLabel={{
              value: stats.students,
              label: 'Students',
            }}
          />
          <FeeSummaryBar fees={stats.fees} />
        </ChartCard>

        <ChartCard title="Attendance Distribution" icon={Calendar}>
          <AttendanceDonut
            data={attendanceData}
            height={300}
            centerLabel={{
              value: `${stats.attendance.averagePercentage}%`,
              label: 'Weighted Avg',
            }}
          />
        </ChartCard>
      </div>

      {/* Monthly trend (full width) */}
      <ChartCard title="Attendance Trend — Last 12 Months" icon={TrendingUp}>
        <MonthlyTrendChart
          data={attOverview.monthlyTrend}
          height={300}
          color="#6366f1"
        />
      </ChartCard>

      {/* Recent activity */}
      <ChartCard title="Recent Notifications" icon={Bell}>
        <div className="space-y-3">
          {stats.recentNotifications?.length > 0 ? (
            stats.recentNotifications.map((n) => (
              <div
                key={n.id}
                className="flex items-start gap-3 p-3 bg-dark-700/40 rounded-lg border border-white/5 hover:border-primary-500/30 transition"
              >
                <div className="w-2 h-2 rounded-full bg-primary-500 mt-2 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{n.title}</p>
                  <p className="text-sm text-slate-400 line-clamp-2">{n.message}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {new Date(n.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <p className="text-slate-400 text-sm text-center py-4">
              No recent activity
            </p>
          )}
        </div>
      </ChartCard>
    </div>
  );
}

/* ---------------- Helpers ---------------- */

function formatNumber(n) {
  if (n === null || n === undefined) return '0';
  const num = Number(n);
  if (num >= 10000000) return (num / 10000000).toFixed(2) + ' Cr';
  if (num >= 100000) return (num / 100000).toFixed(2) + ' L';
  if (num >= 1000) return (num / 1000).toFixed(1) + ' K';
  return num.toLocaleString();
}

function FeeSummaryBar({ fees }) {
  const total = (fees.paid || 0) + (fees.partial || 0) + (fees.unpaid || 0);
  if (total === 0) return null;

  const pct = (v) => ((v / total) * 100).toFixed(1);

  return (
    <div className="mt-4 pt-4 border-t border-white/5 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">Collection progress</span>
        <span className="text-white font-semibold">
          {pct(fees.paid)}% collected
        </span>
      </div>
      <div className="w-full h-2.5 rounded-full bg-dark-700 overflow-hidden flex">
        <div
          className="bg-emerald-500 h-full transition-all"
          style={{ width: `${pct(fees.paid)}%` }}
          title={`Paid: ${fees.paid}`}
        />
        <div
          className="bg-amber-500 h-full transition-all"
          style={{ width: `${pct(fees.partial)}%` }}
          title={`Partial: ${fees.partial}`}
        />
        <div
          className="bg-rose-500 h-full transition-all"
          style={{ width: `${pct(fees.unpaid)}%` }}
          title={`Unpaid: ${fees.unpaid}`}
        />
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
        <div>
          <p className="text-emerald-400 font-bold">{fees.paid}</p>
          <p className="text-slate-500">Paid</p>
        </div>
        <div>
          <p className="text-amber-400 font-bold">{fees.partial}</p>
          <p className="text-slate-500">Partial</p>
        </div>
        <div>
          <p className="text-rose-400 font-bold">{fees.unpaid}</p>
          <p className="text-slate-500">Unpaid</p>
        </div>
      </div>
    </div>
  );
}