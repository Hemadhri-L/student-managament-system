import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, UserPlus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../api/axios';
import Loader from '../../components/Loader';

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    const [s, c] = await Promise.all([API.get('/users/students'), API.get('/courses')]);
    setStudents(s.data);
    setCourses(c.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const promote = async (userId) => {
    if (!window.confirm('Promote this student to teacher?')) return;
    try {
      await API.post(`/users/promote/${userId}`);
      toast.success('Promoted to teacher');
      load();
    } catch (e) { toast.error(e.response?.data?.message || 'Failed'); }
  };

  const remove = async (userId) => {
    if (!window.confirm('Delete this user permanently?')) return;
    try {
      await API.delete(`/users/${userId}`);
      toast.success('Deleted');
      load();
    } catch (e) { toast.error('Failed'); }
  };

  const assign = async () => {
    try {
      await API.put(`/users/students/${editing.id}/assign`, {
        course_id: editing.course_id,
        semester: editing.semester,
      });
      toast.success('Student assigned');
      setEditing(null);
      load();
    } catch (e) { toast.error('Failed'); }
  };

  if (loading) return <Loader />;

  const filtered = students.filter((s) =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.usn?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-3xl font-bold text-white">Manage Students</h1>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
          <input
            className="input pl-11 w-full"
            placeholder="Search by name or USN..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left min-w-[750px]">
            <thead>
              <tr className="text-slate-400 text-sm border-b border-white/10">
                <th className="py-3 px-4">USN</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4 text-center">Sem</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <motion.tr
                  key={s.id}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="border-b border-white/5 hover:bg-white/5"
                >
                  <td className="py-3 px-4 font-mono text-primary-300">{s.usn}</td>
                  <td className="py-3 px-4 text-white">{s.name}</td>
                  <td className="py-3 px-4 text-slate-400 truncate max-w-[180px]" title={s.email}>{s.email}</td>
                  <td className="py-3 px-4 text-slate-300">{s.course_name || '—'}</td>
                  <td className="py-3 px-4 text-slate-300 text-center">{s.semester || '—'}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button onClick={() => setEditing(s)} className="btn-ghost text-xs">Assign</button>
                    <button onClick={() => promote(s.user_id)} className="btn-ghost text-xs text-primary-300">
                      <UserPlus className="w-4 h-4 inline mr-1" /> Promote
                    </button>
                    <button onClick={() => remove(s.user_id)} className="btn-ghost text-xs text-rose-400">
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </motion.tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">No students found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass p-6 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl">
            <h3 className="text-xl font-bold text-white mb-4">Assign Course / Semester</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Course</label>
                <select
                  className="input"
                  value={editing.course_id || ''}
                  onChange={(e) => setEditing({ ...editing, course_id: e.target.value })}
                >
                  <option value="">Select course</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Semester</label>
                <input
                  type="number" min="1" max="8" className="input"
                  value={editing.semester || ''}
                  onChange={(e) => setEditing({ ...editing, semester: e.target.value })}
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
                <button className="btn-primary px-5" onClick={assign}>Save</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}