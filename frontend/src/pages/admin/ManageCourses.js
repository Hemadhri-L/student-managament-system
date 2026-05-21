import { useEffect, useState } from 'react';
import { Plus, Trash2, Edit } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../api/axios';
import Loader from '../../components/Loader';

export default function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ id: null, name: '', code: '', duration_years: 4 });
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data } = await API.get('/courses');
    setCourses(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (form.id) await API.put(`/courses/${form.id}`, form);
      else await API.post('/courses', form);
      toast.success('Saved');
      setShowForm(false);
      setForm({ id: null, name: '', code: '', duration_years: 4 });
      load();
    } catch {
      toast.error('Failed');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this course?')) return;
    try {
      await API.delete(`/courses/${id}`);
      toast.success('Deleted');
      load();
    } catch {
      toast.error('Failed');
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Courses</h1>
        <button
          onClick={() => {
            setForm({ id: null, name: '', code: '', duration_years: 4 });
            setShowForm(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Course
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {courses.map((c) => (
          <div key={c.id} className="card p-4 sm:p-5 hover:border-primary-500/30 transition-all duration-300">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold text-white leading-tight">{c.name}</h3>
                <p className="text-sm text-primary-300 font-mono mt-1">{c.code}</p>
                <p className="text-xs text-slate-400 mt-2 bg-white/5 px-2 py-0.5 rounded-full inline-block">
                  {c.duration_years} years
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setForm(c);
                    setShowForm(true);
                  }}
                  className="text-slate-400 hover:text-white p-1 rounded hover:bg-white/5 transition"
                  aria-label="Edit course"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(c.id)}
                  className="text-rose-400 hover:text-rose-300 p-1 rounded hover:bg-white/5 transition"
                  aria-label="Delete course"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {courses.length === 0 && (
          <p className="text-slate-500 text-sm col-span-full text-center py-8">
            No courses yet. Click "Add Course" to create one.
          </p>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={submit} className="glass p-6 w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl space-y-4">
            <h3 className="text-xl font-bold text-white">
              {form.id ? 'Edit' : 'New'} Course
            </h3>

            <div>
              <label className="label">Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Computer Science Engineering"
              />
            </div>

            <div>
              <label className="label">Code</label>
              <input
                className="input"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g., CSE"
              />
            </div>

            <div>
              <label className="label">Duration (years)</label>
              <input
                type="number"
                min="1"
                max="10"
                className="input"
                value={form.duration_years}
                onChange={(e) =>
                  setForm({ ...form, duration_years: e.target.value })
                }
              />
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
    </div>
  );
}