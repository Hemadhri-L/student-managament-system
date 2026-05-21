import { useEffect, useState } from 'react';
import { Save, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../../api/axios';

export default function AssignMarks() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await API.get('/subjects/my');
        setSubjects(data);
      } catch {
        toast.error('Failed to load subjects');
      }
    })();
  }, []);

  useEffect(() => {
    if (!subjectId) {
      setStudents([]);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const { data } = await API.get(`/marks/subject/${subjectId}`);
        setStudents(data);
      } catch {
        toast.error('Failed to load marks');
      } finally {
        setLoading(false);
      }
    })();
  }, [subjectId]);

  const updateField = (studentId, field, value) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.student_id === studentId ? { ...s, [field]: value } : s
      )
    );
  };

  const save = async () => {
    if (!subjectId) return toast.error('Select a subject');
    setSaving(true);
    try {
      await API.post('/marks/save', {
        subject_id: subjectId,
        records: students.map((s) => ({
          student_id: s.student_id,
          internal_marks: Number(s.internal_marks) || 0,
          external_marks: Number(s.external_marks) || 0,
        })),
      });
      toast.success('Marks saved');
    } catch {
      toast.error('Failed to save marks');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (publish) => {
    try {
      await API.put('/marks/publish', {
        subject_id: subjectId,
        published: publish,
      });
      toast.success(publish ? 'Marks published' : 'Marks unpublished');
      // refresh
      const { data } = await API.get(`/marks/subject/${subjectId}`);
      setStudents(data);
    } catch {
      toast.error('Failed');
    }
  };

  const isPublished = students.length > 0 && students[0].published === 1;

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-3xl font-bold text-white">Assign Marks</h1>

      <div className="card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 p-4 sm:p-5 lg:p-6">
        <div>
          <label className="label">Subject</label>
          <select
            className="input"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
          >
            <option value="">Select subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            onClick={save}
            disabled={saving || students.length === 0}
            className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
          >
            <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Marks'}
          </button>
        </div>

        <div className="flex items-end sm:col-span-2 lg:col-span-1">
          {subjectId && students.length > 0 && (
            <button
              onClick={() => togglePublish(!isPublished)}
              className="btn-ghost w-full flex items-center justify-center gap-2 py-2.5 bg-white/5 hover:bg-white/10 rounded-lg transition"
            >
              {isPublished ? (
                <>
                  <EyeOff className="w-4 h-4 text-amber-400" /> Unpublish Marks
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4 text-emerald-400" /> Publish to Students
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <p className="text-center py-10 text-slate-400">Loading...</p>
        ) : students.length === 0 ? (
          <p className="text-center py-10 text-slate-500">
            {subjectId ? 'No students.' : 'Select a subject to begin.'}
          </p>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left min-w-[650px]">
              <thead>
                <tr className="text-slate-400 text-sm border-b border-white/10">
                  <th className="py-3 px-4">USN</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Internal (/40)</th>
                  <th className="py-3 px-4">External (/60)</th>
                  <th className="py-3 px-4">Total</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const total =
                    Number(s.internal_marks || 0) + Number(s.external_marks || 0);
                  return (
                    <tr
                      key={s.student_id}
                      className="border-b border-white/5 hover:bg-white/5"
                    >
                      <td className="py-3 px-4 font-mono text-primary-300">
                        {s.usn}
                      </td>
                      <td className="py-3 px-4 text-white font-medium">{s.name}</td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          max="40"
                          value={s.internal_marks || 0}
                          onChange={(e) =>
                            updateField(s.student_id, 'internal_marks', e.target.value)
                          }
                          className="input w-24 py-1.5"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="number"
                          min="0"
                          max="60"
                          value={s.external_marks || 0}
                          onChange={(e) =>
                            updateField(s.student_id, 'external_marks', e.target.value)
                          }
                          className="input w-24 py-1.5"
                        />
                      </td>
                      <td className="py-3 px-4 font-semibold text-emerald-400">
                        {total} <span className="text-xs text-slate-500">/ 100</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}