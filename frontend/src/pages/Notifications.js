import { useEffect, useState } from 'react';
import { Bell, Check, Send } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import API from '../api/axios';
import Loader from '../components/Loader';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../socket/socket';

export default function Notifications() {
  const { user } = useAuth();
  const [inbox, setInbox] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCompose, setShowCompose] = useState(false);
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({
    title: '',
    message: '',
    audience_type: 'all',
    audience_value: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await API.get('/notifications/me');
      setInbox(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (user?.role === 'admin' || user?.role === 'teacher') {
      API.get('/courses').then((r) => setCourses(r.data)).catch(() => {});
    }
    const socket = getSocket();
    if (!socket) return;
    const handler = () => load();
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [user]);

  const markRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      load();
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await API.put('/notifications/read-all');
      toast.success('All marked as read');
      load();
    } catch {}
  };

  const send = async (e) => {
    e.preventDefault();
    try {
      await API.post('/notifications', form);
      toast.success('Notification sent');
      setShowCompose(false);
      setForm({ title: '', message: '', audience_type: 'all', audience_value: '' });
    } catch {
      toast.error('Failed to send');
    }
  };

  if (loading) return <Loader />;

  const canSend = user?.role === 'admin' || user?.role === 'teacher';

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h1 className="text-3xl font-bold text-white">Notifications</h1>
        <div className="flex gap-2">
          <button onClick={markAllRead} className="btn-ghost flex items-center gap-2">
            <Check className="w-4 h-4" /> Mark all read
          </button>
          {canSend && (
            <button onClick={() => setShowCompose(true)} className="btn-primary flex items-center gap-2">
              <Send className="w-4 h-4" /> Send Notification
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {inbox.length === 0 ? (
          <div className="card text-center py-12">
            <Bell className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No notifications yet</p>
          </div>
        ) : (
          inbox.map((n, idx) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.03 }}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`card cursor-pointer transition-all hover:border-primary-500/40 ${
                !n.is_read ? 'border-primary-500/30 bg-primary-500/5' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`mt-2 w-2 h-2 rounded-full ${!n.is_read ? 'bg-primary-500' : 'bg-slate-600'}`} />
                <div className="flex-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="font-semibold text-white">{n.title}</h4>
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-slate-300 text-sm mt-1">{n.message}</p>
                  <p className="text-xs text-slate-500 mt-2">From: {n.sender}</p>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {showCompose && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={send} className="glass p-6 w-full max-w-md max-h-[90vh] overflow-y-auto space-y-3">
            <h3 className="text-xl font-bold text-white">Send Notification</h3>

            <div>
              <label className="label">Title</label>
              <input
                className="input"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Message</label>
              <textarea
                className="input"
                rows="4"
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>

            <div>
              <label className="label">Audience</label>
              <select
                className="input"
                value={form.audience_type}
                onChange={(e) => setForm({ ...form, audience_type: e.target.value, audience_value: '' })}
              >
                <option value="all">All Students</option>
                <option value="course">Specific Course</option>
                <option value="semester">Specific Semester</option>
              </select>
            </div>

            {form.audience_type === 'course' && (
              <div>
                <label className="label">Course</label>
                <select
                  className="input"
                  required
                  value={form.audience_value}
                  onChange={(e) => setForm({ ...form, audience_value: e.target.value })}
                >
                  <option value="">Select course</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            {form.audience_type === 'semester' && (
              <div>
                <label className="label">Semester (1-8)</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  required
                  className="input"
                  value={form.audience_value}
                  onChange={(e) => setForm({ ...form, audience_value: e.target.value })}
                />
              </div>
            )}

            <div className="flex gap-2 justify-end pt-2">
              <button type="button" className="btn-ghost" onClick={() => setShowCompose(false)}>
                Cancel
              </button>
              <button type="submit" className="btn-primary">Send</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}