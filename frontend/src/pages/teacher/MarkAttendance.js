import { useEffect, useState } from 'react';
import { Check, X, Clock, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../api/axios';

export default function MarkAttendance() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load teacher's subjects
  useEffect(() => {
    (async () => {
      try {
        const { data } = await API.get('/subjects/my');
        setSubjects(data);
      } catch {
        toast.error('Failed to load subjects');
      }
    })();
  }, []);

  // Load students whenever subject or date changes
  useEffect(() => {
    if (!subjectId) {
      setStudents([]);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const { data } = await API.get(
          `/attendance/subject/${subjectId}?date=${date}`
        );
        setStudents(
          data.map((s) => ({ ...s, status: s.status || 'present' }))
        );
      } catch {
        toast.error('Failed to load students');
      } finally {
        setLoading(false);
      }
    })();
  }, [subjectId, date]);

  const setStatus = (studentId, status) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.student_id === studentId ? { ...s, status } : s
      )
    );
  };

  const markAll = (status) => {
    setStudents((prev) => prev.map((s) => ({ ...s, status })));
  };

  const save = async () => {
    if (!subjectId || students.length === 0) {
      toast.error('Select a subject first');
      return;
    }
    setSaving(true);
    try {
      await API.post('/attendance/mark', {
        subject_id: subjectId,
        date,
        records: students.map((s) => ({
          student_id: s.student_id,
          status: s.status,
        })),
      });
      toast.success('Attendance saved successfully');
    } catch {
      toast.error('Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  // Status pill button
  const StatusBtn = ({ active, onClick, label, icon: Icon, activeClass }) => (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition border
        ${active
          ? activeClass
          : 'bg-dark-700 text-slate-400 hover:text-white border-transparent'}`}
    >
      <Icon className="w-3.5 h-3.5" /> {label}
    </button>
  );

  // Summary counts
  const counts = students.reduce(
    (acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0 }
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">Mark Attendance</h1>

      {/* Filters */}
      <div className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 p-4 sm:p-5 lg:p-6">
        <div>
          <label className="label">Subject</label>
          <select
            className="input"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="">Select subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="label">Date</label>
          <input
            type="date"
            className="input"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          <button
            onClick={save}
            disabled={saving || students.length === 0}
            className="btn-primary w-full flex items-center justify-center gap-2 py-2.5 sm:py-3"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      {/* Bulk actions + summary */}
      {students.length > 0 && (
        <div className="card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="badge bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-3 py-1 text-xs">
              Present: {counts.present}
            </span>
            <span className="badge bg-rose-500/20 text-rose-300 border border-rose-500/30 px-3 py-1 text-xs">
              Absent: {counts.absent}
            </span>
            <span className="badge bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3 py-1 text-xs">
              Late: {counts.late}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => markAll('present')}
              className="btn-ghost text-xs py-1.5 px-3 bg-white/5 hover:bg-white/10 rounded-lg transition"
            >
              Mark all Present
            </button>
            <button
              onClick={() => markAll('absent')}
              className="btn-ghost text-xs py-1.5 px-3 bg-white/5 hover:bg-white/10 rounded-lg transition"
            >
              Mark all Absent
            </button>
          </div>
        </div>
      )}

      {/* Student list */}
      <div className="card overflow-hidden">
        {loading ? (
          <p className="text-center py-10 text-slate-400">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="text-center py-10 text-slate-500">
            {subjectId
              ? 'No students found for this subject.'
              : 'Select a subject to begin.'}
          </p>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left min-w-[650px]">
              <thead>
                <tr className="text-slate-400 text-sm border-b border-white/10">
                  <th className="py-3 px-4">USN</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr
                    key={s.student_id}
                    className="border-b border-white/5 hover:bg-white/5"
                  >
                    <td className="py-3 px-4 font-mono text-primary-300">{s.usn}</td>
                    <td className="py-3 px-4 text-white font-medium">{s.name}</td>
                    <td className="py-3 px-4">
                      <div className="flex gap-2 justify-end">
                        <StatusBtn
                          active={s.status === 'present'}
                          onClick={() => setStatus(s.student_id, 'present')}
                          label="Present"
                          icon={Check}
                          activeClass="bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                        />
                        <StatusBtn
                          active={s.status === 'absent'}
                          onClick={() => setStatus(s.student_id, 'absent')}
                          label="Absent"
                          icon={X}
                          activeClass="bg-rose-500/20 text-rose-300 border-rose-500/40"
                        />
                        <StatusBtn
                          active={s.status === 'late'}
                          onClick={() => setStatus(s.student_id, 'late')}
                          label="Late"
                          icon={Clock}
                          activeClass="bg-amber-500/20 text-amber-300 border-amber-500/40"
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}