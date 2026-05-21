import { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';
import API from '../../api/axios';
import Loader from '../../components/Loader';

export default function MySubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await API.get('/subjects/my');
      setSubjects(data);
      setLoading(false);
    })();
  }, []);

  if (loading) return <Loader />;

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">My Subjects</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map((s) => (
          <div key={s.id} className="card p-4 sm:p-6 hover:border-primary-500/40 transition">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-primary-600/20 border border-primary-500/30">
                <BookOpen className="w-6 h-6 text-primary-300" />
              </div>
              <div>
                <h3 className="font-bold text-white">{s.name}</h3>
                <p className="text-sm text-primary-300 font-mono">{s.code}</p>
                <p className="text-xs text-slate-400 mt-1">
                  {s.course_name} • Semester {s.semester} • {s.credits} credits
                </p>
              </div>
            </div>
          </div>
        ))}
        {subjects.length === 0 && (
          <p className="text-slate-500 text-sm col-span-full text-center py-8">
            No subjects assigned. Please contact admin.
          </p>
        )}
      </div>
    </div>
  );
}