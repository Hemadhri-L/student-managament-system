import { useEffect, useState } from 'react';
import API from '../../api/axios';
import Loader from '../../components/Loader';

export default function ManageTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await API.get('/users/teachers');
      setTeachers(data);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">Manage Teachers</h1>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left min-w-[700px]">
            <thead>
              <tr className="text-slate-400 text-sm border-b border-white/10">
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 text-center">Subjects Assigned</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 font-mono text-primary-300">{t.employee_id}</td>
                  <td className="py-3 px-4 text-white">{t.name}</td>
                  <td className="py-3 px-4 text-slate-400 truncate max-w-[200px]" title={t.email}>{t.email}</td>
                  <td className="py-3 px-4 text-slate-300">{t.department || '—'}</td>
                  <td className="py-3 px-4 text-slate-300 text-center">{t.subject_count || 0}</td>
                </tr>
              ))}
              {teachers.length === 0 && (
                <tr><td colSpan="5" className="text-center py-8 text-slate-500">No teachers yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}