import { useState, useEffect } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, BookOpen, Calendar, FileText,
  Bell, DollarSign, User, LogOut, GraduationCap, Menu, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/NotificationBell';

const menuByRole = {
  admin: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/students', label: 'Students', icon: Users },
    { to: '/teachers', label: 'Teachers', icon: GraduationCap },
    { to: '/courses', label: 'Courses', icon: BookOpen },
    { to: '/subjects', label: 'Subjects', icon: FileText },
    { to: '/fees', label: 'Fees', icon: DollarSign },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: User },
  ],
  teacher: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/my-subjects', label: 'My Subjects', icon: BookOpen },
    { to: '/attendance', label: 'Attendance', icon: Calendar },
    { to: '/marks', label: 'Marks', icon: FileText },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: User },
  ],
  student: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/my-attendance', label: 'Attendance', icon: Calendar },
    { to: '/my-marks', label: 'Marks', icon: FileText },
    { to: '/my-fees', label: 'Fees', icon: DollarSign },
    { to: '/notifications', label: 'Notifications', icon: Bell },
    { to: '/profile', label: 'Profile', icon: User },
  ],
};

export default function MainLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const items = menuByRole[user?.role] || [];

  const handleLogout = () => { logout(); nav('/login'); };

  // Scroll lock when mobile menu is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <div className="min-h-screen flex bg-dark-900 relative overflow-hidden">
      {/* Dark Blurred Backdrop Overlay for Mobile Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-30 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Drawer */}
      <aside
        className={`fixed lg:sticky lg:top-0 left-0 z-40 w-64 h-screen bg-dark-800 border-r border-white/5 flex flex-col transition-transform duration-300 ease-in-out transform
          ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-6 border-b border-white/5 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-glow">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-white">College ERP</h1>
              <p className="text-xs text-slate-400 capitalize">{user?.role} Panel</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to} end
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl transition-all
                ${isActive
                  ? 'bg-primary-600/20 text-primary-300 border border-primary-500/30'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'}`
              }
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm font-medium">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/5 flex-shrink-0">
          <button onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-rose-400 hover:bg-rose-500/10 rounded-xl transition">
            <LogOut className="w-5 h-5" />
            <span className="text-sm font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <header className="h-16 bg-dark-800/60 backdrop-blur-md border-b border-white/5 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 flex-shrink-0">
          <button 
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-white/5 text-white transition-colors"
            onClick={() => setOpen(!open)}
            aria-label="Toggle Navigation"
          >
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          
          <div className="flex-1" />
          
          <div className="flex items-center gap-2 sm:gap-4">
            <NotificationBell />
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="text-right hidden sm:block">
                <p className="text-sm text-white font-medium truncate max-w-[120px]">{user?.name}</p>
                <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
              </div>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center text-white text-sm sm:text-base font-semibold shadow-glow flex-shrink-0">
                {user?.name?.[0]?.toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-y-auto bg-dark-900">
          <div className="max-w-7xl mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}