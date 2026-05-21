import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../api/axios';
import Loader from '../../components/Loader';

export default function ManageSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    id: null,
    name: '',
    code: '',
    course_id: '',
    semester: 1,
    credits: 4,
  });
  const [showForm, setShowForm] = useState(false);
  const [assigning, setAssigning] = useState(null);

  const load = async () => {
    setLoading(true);
    const [s, c, t] = await Promise.all([
      API.get('/subjects'),
      API.get('/courses'),
      API.get('/users/teachers'),
    ]);
    setSubjects(s.data);
    setCourses(c.data);
    setTeachers(t.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (form.id) await API.put(`/subjects/${form.id}`, form);
      else await API.post('/subjects', form);
      toast.success('Saved');
      setShowForm(false);
      setForm({ id: null, name: '', code: '', course_id: '', semester: 1, credits: 4 });
      load();
    } catch {
      toast.error('Failed');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this subject?')) return;
    await API.delete(`/subjects/${id}`);
    toast.success('Deleted');
    load();
  };

  const assignTeacher = async (teacher_id) => {
    try {
      await API.post('/subjects/assign-teacher', {
        teacher_id,
        subject_id: assigning.id,
      });
      toast.success('Teacher assigned');
      setAssigning(null);
    } catch {
      toast.error('Failed');
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Subjects</h1>
        <button
          onClick={() => {
            setForm({ id: null, name: '', code: '', course_id: '', semester: 1, credits: 4 });
            setShowForm(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Subject
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left min-w-[750px]">
            <thead>
              <tr className="text-slate-400 text-sm border-b border-white/10">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4 text-center">Sem</th>
                <th className="py-3 px-4 text-center">Credits</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => (
                <tr key={s.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 font-mono text-primary-300">{s.code}</td>
                  <td className="py-3 px-4 text-white">{s.name}</td>
                  <td className="py-3 px-4 text-slate-300">{s.course_name}</td>
                  <td className="py-3 px-4 text-slate-300 text-center">{s.semester}</td>
                  <td className="py-3 px-4 text-slate-300 text-center">{s.credits}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => setAssigning(s)}
                      className="btn-ghost text-xs"
                    >
                      <UserPlus className="w-4 h-4 inline mr-1" /> Assign Teacher
                    </button>
                    <button
                      onClick={() => {
                        setForm(s);
                        setShowForm(true);
                      }}
                      className="text-slate-400 hover:text-white inline-block p-1"
                      aria-label="Edit subject"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => remove(s.id)}
                      className="text-rose-400 hover:text-rose-300 inline-block p-1"
                      aria-label="Delete subject"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {subjects.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500">
                    No subjects yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="glass p-6 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl space-y-4">
            <h3 className="text-xl font-bold text-white">
              {form.id ? 'Edit' : 'New'} Subject
            </h3>

            <div>
              <label className="label">Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Code</label>
              <input
                className="input"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Course</label>
              <select
                className="input"
                required
                value={form.course_id}
                onChange={(e) => setForm({ ...form, course_id: e.target.value })}
              >
                <option value="">Select course</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Semester</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  className="input"
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                />
              </div>
              <div>
                <label className="label">Credits</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  className="input"
                  value={form.credits}
                  onChange={(e) => setForm({ ...form, credits: e.target.value })}
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary px-5">
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {assigning && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass p-6 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl">
            <h3 className="text-xl font-bold text-white mb-2">Assign Teacher</h3>
            <p className="text-slate-400 text-sm mb-4">
              Subject: <span className="text-white">{assigning.name}</span>
            </p>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {teachers.map((t) => (
                <button
                  key={t.id}
                  onClick={() => assignTeacher(t.id)}
                  className="w-full text-left p-3 bg-dark-700/60 hover:bg-primary-600/20 rounded-xl transition border border-white/5"
                >
                  <p className="text-white font-medium">{t.name}</p>
                  <p className="text-xs text-slate-400 font-mono mt-0.5">{t.employee_id}</p>
                </button>
              ))}
              {teachers.length === 0 && (
                <p className="text-slate-500 text-center py-4">
                  No teachers available
                </p>
              )}
            </div>
            <button
              className="btn-ghost w-full mt-5"
              onClick={() => setAssigning(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}