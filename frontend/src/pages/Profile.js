import { useState, useRef } from 'react';
import { Camera, Save, Lock, Mail, Phone, User, Shield, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Profile() {
  const { user, refetch } = useAuth();
  const fileRef = useRef();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [pwd, setPwd] = useState({ oldPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);

  const uploadAvatar = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File too large (max 5MB)');
      return;
    }
    const fd = new FormData();
    fd.append('avatar', file);
    try {
      await API.post('/profile/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Avatar updated');
      await refetch();
    } catch {
      toast.error('Upload failed');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await API.put('/profile', form);
      toast.success('Profile updated');
      await refetch();
    } catch {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwd.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setChangingPwd(true);
    try {
      await API.put('/auth/change-password', pwd);
      toast.success('Password changed successfully');
      setPwd({ oldPassword: '', newPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setChangingPwd(false);
    }
  };

  const avatarUrl = user?.profile_image
    ? `http://localhost:5000${user.profile_image}`
    : null;

  const roleColors = {
    admin: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    teacher: 'bg-primary-500/20 text-primary-300 border-primary-500/40',
    student: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">My Profile</h1>

      {/* Profile Header Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-4 sm:p-6 relative overflow-hidden"
      >
        {/* Decorative gradient */}
        <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-primary-600/30 via-primary-500/10 to-transparent" />

        <div className="relative flex flex-col sm:flex-row items-center gap-6 pt-4">
          {/* Avatar */}
          <div className="relative group">
            <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-dark-800 shadow-glow bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
              {avatarUrl ? (
                <img src={avatarUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-bold text-white">
                  {user?.name?.[0]?.toUpperCase()}
                </span>
              )}
            </div>
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-primary-600 hover:bg-primary-700 border-2 border-dark-800 flex items-center justify-center transition shadow-lg"
              title="Change avatar"
            >
              <Camera className="w-4 h-4 text-white" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={uploadAvatar}
            />
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-2xl font-bold text-white">{user?.name}</h2>
            <p className="text-slate-400 text-sm mt-1 flex items-center gap-2 justify-center sm:justify-start">
              <Mail className="w-4 h-4" /> {user?.email}
            </p>
            <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
              <span className={`badge border capitalize ${roleColors[user?.role]}`}>
                <Shield className="w-3 h-3 mr-1 inline" /> {user?.role}
              </span>
              {user?.usn && (
                <span className="badge bg-primary-500/10 text-primary-300 border border-primary-500/30 font-mono">
                  {user.usn}
                </span>
              )}
              {user?.employee_id && (
                <span className="badge bg-blue-500/10 text-blue-300 border border-blue-500/30 font-mono">
                  {user.employee_id}
                </span>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Edit Profile */}
        <motion.form
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onSubmit={saveProfile}
          className="card p-4 sm:p-6 space-y-4"
        >
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <User className="w-5 h-5 text-primary-400" /> Account Info
          </h3>

          <div>
            <label className="label">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                className="input pl-11"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                className="input pl-11 opacity-60 cursor-not-allowed"
                value={user?.email || ''}
                disabled
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">Email cannot be changed</p>
          </div>

          <div>
            <label className="label">Phone</label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                className="input pl-11"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Optional"
              />
            </div>
          </div>

          {user?.joined_date && (
            <div className="flex items-center gap-2 text-sm text-slate-400 pt-2">
              <Calendar className="w-4 h-4" />
              Joined: {new Date(user.joined_date).toLocaleDateString()}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </motion.form>

        {/* Change Password */}
        <motion.form
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          onSubmit={changePassword}
          className="card p-4 sm:p-6 space-y-4"
        >
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-rose-400" /> Change Password
          </h3>

          <div>
            <label className="label">Current Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="password"
                className="input pl-11"
                required
                value={pwd.oldPassword}
                onChange={(e) => setPwd({ ...pwd, oldPassword: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 w-5 h-5 text-slate-500" />
              <input
                type="password"
                className="input pl-11"
                required
                minLength="6"
                value={pwd.newPassword}
                onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">Minimum 6 characters</p>
          </div>

          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
            <p className="text-xs text-amber-300">
              ⚠️ You will remain signed in after changing your password.
            </p>
          </div>

          <button
            type="submit"
            disabled={changingPwd}
            className="btn-primary w-full flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700"
          >
            <Lock className="w-4 h-4" />
            {changingPwd ? 'Updating...' : 'Update Password'}
          </button>
        </motion.form>
      </div>
    </div>
  );
}