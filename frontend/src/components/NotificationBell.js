import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import { getSocket } from '../socket/socket';
import toast from 'react-hot-toast';

export default function NotificationBell() {
  const [count, setCount] = useState(0);
  const nav = useNavigate();

  const load = async () => {
    try {
      const { data } = await API.get('/notifications/me/unread-count');
      setCount(data.count);
    } catch {}
  };

  useEffect(() => {
    load();
    const socket = getSocket();
    if (!socket) return;
    const handler = (n) => {
      setCount((c) => c + 1);
      toast.success(`🔔 ${n.title}`);
    };
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, []);

  return (
    <button onClick={() => nav('/notifications')} className="relative p-2 hover:bg-white/5 rounded-lg transition">
      <Bell className="w-5 h-5 text-white" />
      {count > 0 && (
        <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
}