import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../api/axios';
import Loader from '../../components/Loader';

export default function ManageFees() {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    id: null,
    student_id: '',
    total_amount: '',
    paid_amount: 0,
    due_date: '',
  });
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    const [f, s] = await Promise.all([
      API.get('/fees'),
      API.get('/users/students'),
    ]);
    setFees(f.data);
    setStudents(s.data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      if (form.id) {
        await API.put(`/fees/${form.id}`, { paid_amount: form.paid_amount });
      } else {
        await API.post('/fees', form);
      }
      toast.success('Saved');
      setShowForm(false);
      setForm({ id: null, student_id: '', total_amount: '', paid_amount: 0, due_date: '' });
      load();
    } catch {
      toast.error('Failed');
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this fee record?')) return;
    await API.delete(`/fees/${id}`);
    toast.success('Deleted');
    load();
  };

  const statusBadge = (status) => {
    const map = {
      paid: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      partial: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
      unpaid: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    };
    return <span className={`badge border ${map[status]}`}>{status}</span>;
  };

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Fees Management</h1>
        <button
          onClick={() => {
            setForm({ id: null, student_id: '', total_amount: '', paid_amount: 0, due_date: '' });
            setShowForm(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> New Fee Record
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left min-w-[750px]">
            <thead>
              <tr className="text-slate-400 text-sm border-b border-white/10">
                <th className="py-3 px-4">USN</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4">Paid</th>
                <th className="py-3 px-4">Due Date</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 font-mono text-primary-300">{f.usn}</td>
                  <td className="py-3 px-4 text-white font-medium">{f.student_name}</td>
                  <td className="py-3 px-4 text-slate-300">₹{f.total_amount}</td>
                  <td className="py-3 px-4 text-emerald-400 font-semibold">₹{f.paid_amount}</td>
                  <td className="py-3 px-4 text-slate-400">
                    {new Date(f.due_date).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">{statusBadge(f.status)}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => {
                        setForm({ ...f, due_date: f.due_date?.split('T')[0] });
                        setShowForm(true);
                      }}
                      className="text-slate-400 hover:text-white p-1 inline-block"
                      aria-label="Edit fee record"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => remove(f.id)} 
                      className="text-rose-400 hover:text-rose-300 p-1 inline-block"
                      aria-label="Delete fee record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {fees.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center py-8 text-slate-500">
                    No fee records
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
              {form.id ? 'Update Payment' : 'New Fee Record'}
            </h3>

            {!form.id && (
              <>
                <div>
                  <label className="label">Student</label>
                  <select
                    className="input"
                    required
                    value={form.student_id}
                    onChange={(e) => setForm({ ...form, student_id: e.target.value })}
                  >
                    <option value="">Select student</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.usn} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Total Amount</label>
                  <input
                    type="number"
                    className="input"
                    required
                    value={form.total_amount}
                    onChange={(e) => setForm({ ...form, total_amount: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Due Date</label>
                  <input
                    type="date"
                    className="input"
                    required
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                  />
                </div>
              </>
            )}

            <div>
              <label className="label">Paid Amount</label>
              <input
                type="number"
                className="input"
                required
                value={form.paid_amount}
                onChange={(e) => setForm({ ...form, paid_amount: e.target.value })}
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