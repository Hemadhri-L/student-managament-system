import { useEffect, useState } from 'react';
import { BookOpen, Calendar, FileText, Users } from 'lucide-react';
import API from '../../api/axios';
import StatCard from '../../components/StatCard';
import Loader from '../../components/Loader';

export default function TeacherDashboard() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await API.get('/subjects/my');
      setSubjects(data);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-3xl font-bold text-white">Teacher Dashboard</h1>
        <p className="text-slate-400 mt-1">Manage your subjects, attendance & marks</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatCard title="My Subjects" value={subjects.length} icon={BookOpen} color="primary" />
        <StatCard title="Quick Actions" value="2" icon={Calendar} color="green" delay={0.1} />
        <StatCard title="Departments" value={new Set(subjects.map(s => s.course_name)).size} icon={Users} color="blue" delay={0.2} />
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary-400" /> My Assigned Subjects
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {subjects.map((s) => (
            <div
              key={s.id}
              className="p-4 bg-dark-700/50 rounded-xl border border-white/5 hover:border-primary-500/30 transition"
            >
              <h4 className="font-semibold text-white truncate">{s.name}</h4>
              <p className="text-sm text-primary-300 font-mono">{s.code}</p>
              <p className="text-xs text-slate-400 mt-2">
                {s.course_name} • Sem {s.semester}
              </p>
            </div>
          ))}
          {subjects.length === 0 && (
            <p className="text-slate-500 text-sm col-span-full">
              No subjects assigned yet. Contact admin.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}