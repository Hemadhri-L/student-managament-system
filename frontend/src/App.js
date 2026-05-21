import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';

import Login from './pages/Login';
import Register from './pages/Register';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageStudents from './pages/admin/ManageStudents';
import ManageTeachers from './pages/admin/ManageTeachers';
import ManageCourses from './pages/admin/ManageCourses';
import ManageSubjects from './pages/admin/ManageSubjects';
import ManageFees from './pages/admin/ManageFees';

// Teacher pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import MySubjects from './pages/teacher/MySubjects';
import MarkAttendance from './pages/teacher/MarkAttendance';
import AssignMarks from './pages/teacher/AssignMarks';

// Student pages
import StudentDashboard from './pages/student/StudentDashboard';
import MyAttendance from './pages/student/MyAttendance';
import MyMarks from './pages/student/MyMarks';
import MyFees from './pages/student/MyFees';

// Shared
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';

function DashboardRouter() {
  const { user } = useAuth();
  if (user?.role === 'admin') return <AdminDashboard />;
  if (user?.role === 'teacher') return <TeacherDashboard />;
  return <StudentDashboard />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { background: '#1e293b', color: '#fff', border: '1px solid #334155' },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            <Route path="/" element={<DashboardRouter />} />

            {/* Admin */}
            <Route path="/students" element={<ProtectedRoute roles={['admin']}><ManageStudents /></ProtectedRoute>} />
            <Route path="/teachers" element={<ProtectedRoute roles={['admin']}><ManageTeachers /></ProtectedRoute>} />
            <Route path="/courses" element={<ProtectedRoute roles={['admin']}><ManageCourses /></ProtectedRoute>} />
            <Route path="/subjects" element={<ProtectedRoute roles={['admin']}><ManageSubjects /></ProtectedRoute>} />
            <Route path="/fees" element={<ProtectedRoute roles={['admin']}><ManageFees /></ProtectedRoute>} />

            {/* Teacher */}
            <Route path="/my-subjects" element={<ProtectedRoute roles={['teacher']}><MySubjects /></ProtectedRoute>} />
            <Route path="/attendance" element={<ProtectedRoute roles={['teacher']}><MarkAttendance /></ProtectedRoute>} />
            <Route path="/marks" element={<ProtectedRoute roles={['teacher']}><AssignMarks /></ProtectedRoute>} />

            {/* Student */}
            <Route path="/my-attendance" element={<ProtectedRoute roles={['student']}><MyAttendance /></ProtectedRoute>} />
            <Route path="/my-marks" element={<ProtectedRoute roles={['student']}><MyMarks /></ProtectedRoute>} />
            <Route path="/my-fees" element={<ProtectedRoute roles={['student']}><MyFees /></ProtectedRoute>} />

            {/* Shared */}
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;