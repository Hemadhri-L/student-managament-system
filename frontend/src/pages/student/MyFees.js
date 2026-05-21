import { useEffect, useState } from 'react';
import { DollarSign, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import API from '../../api/axios';
import Loader from '../../components/Loader';
import StatCard from '../../components/StatCard';
import { getSocket } from '../../socket/socket';

export default function MyFees() {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await API.get('/fees/me');
      setFees(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const socket = getSocket();
    if (!socket) return;
    socket.on('fees:updated', load);
    return () => socket.off('fees:updated', load);
  }, []);

  if (loading) return <Loader />;

  const total = fees.reduce((s, f) => s + Number(f.total_amount), 0);
  const paid = fees.reduce((s, f) => s + Number(f.paid_amount), 0);
  const pending = total - paid;

  const statusBadge = (status) => {
    const map = {
      paid: { cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40', icon: CheckCircle },
      partial: { cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40', icon: Clock },
      unpaid: { cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40', icon: AlertCircle },
    };
    const m = map[status];
    const Icon = m.icon;
    return (
      <span className={`badge border ${m.cls} flex items-center gap-1 w-fit`}>
        <Icon className="w-3 h-3" /> {status}
      </span>
    );
  };

  const isOverdue = (dueDate, status) => {
    if (status === 'paid') return false;
    return new Date(dueDate) < new Date();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">My Fees</h1>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Fees" value={`₹${total}`} icon={DollarSign} color="primary" />
        <StatCard title="Paid" value={`₹${paid}`} icon={CheckCircle} color="green" delay={0.1} />
        <StatCard title="Pending" value={`₹${pending}`} icon={AlertCircle} color={pending > 0 ? 'red' : 'green'} delay={0.2} />
      </div>

      <div className="card">
        <h3 className="text-lg font-semibold text-white mb-4">Payment History</h3>
        {fees.length === 0 ? (
          <p className="text-center py-8 text-slate-500">No fee records yet</p>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left min-w-[600px]">
              <thead>
                <tr className="text-slate-400 text-sm border-b border-white/10">
                  <th className="py-3 px-2">Total</th>
                  <th className="py-3 px-2">Paid</th>
                  <th className="py-3 px-2">Pending</th>
                  <th className="py-3 px-2">Due Date</th>
                  <th className="py-3 px-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((f) => (
                  <tr key={f.id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-3 px-2 text-white font-semibold">₹{f.total_amount}</td>
                    <td className="py-3 px-2 text-emerald-400">₹{f.paid_amount}</td>
                    <td className="py-3 px-2 text-rose-400">
                      ₹{(Number(f.total_amount) - Number(f.paid_amount)).toFixed(2)}
                    </td>
                    <td className="py-3 px-2">
                      <span className={isOverdue(f.due_date, f.status) ? 'text-rose-400 font-semibold' : 'text-slate-300'}>
                        {new Date(f.due_date).toLocaleDateString()}
                        {isOverdue(f.due_date, f.status) && ' (Overdue)'}
                      </span>
                    </td>
                    <td className="py-3 px-2">{statusBadge(f.status)}</td>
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