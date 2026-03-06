import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  GraduationCap, 
  UserCircle, 
  LayoutDashboard, 
  LogOut, 
  Plus, 
  FileText, 
  Users, 
  BarChart3,
  ChevronRight,
  Clock,
  Shield,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Download,
  Trash2,
  Upload
} from 'lucide-react';
import { UserRole, Exam, Result, Question } from './types';

// Components
import TeacherDashboard from './components/TeacherDashboard';
import StudentPortal from './components/StudentPortal';
import ExamInterface from './components/ExamInterface';

export default function App() {
  const [role, setRole] = useState<UserRole>(null);
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [studentInfo, setStudentInfo] = useState<{ name: string; id: string } | null>(null);
  const [examResult, setExamResult] = useState<{ score: number; total: number } | null>(null);

  const handleLogout = () => {
    setRole(null);
    setActiveExam(null);
    setStudentInfo(null);
    setExamResult(null);
  };

  if (activeExam && studentInfo && !examResult) {
    return (
      <ExamInterface 
        exam={activeExam} 
        studentInfo={studentInfo} 
        onComplete={(score, total) => setExamResult({ score, total })}
        onCancel={() => {
          setActiveExam(null);
          setStudentInfo(null);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#1A1A1A] font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => !activeExam && setRole(null)}>
          <div className="bg-indigo-600 p-2 rounded-lg">
            <GraduationCap className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">EduTest <span className="text-indigo-600">CBT</span></h1>
        </div>

        {role && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-full">
              {role === 'teacher' ? <LayoutDashboard className="w-4 h-4 text-indigo-600" /> : <UserCircle className="w-4 h-4 text-indigo-600" />}
              <span className="text-sm font-medium capitalize">{role}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 hover:bg-red-50 text-gray-500 hover:text-red-600 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        )}
      </nav>

      <main className="max-w-7xl mx-auto p-6">
        <AnimatePresence mode="wait">
          {!role ? (
            <motion.div 
              key="role-selection"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center justify-center min-h-[70vh] gap-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-4xl font-extrabold tracking-tight">Welcome to EduTest</h2>
                <p className="text-gray-500 text-lg">Select your portal to continue</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
                <button 
                  onClick={() => setRole('teacher')}
                  className="group bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl hover:border-indigo-500 transition-all text-left flex flex-col gap-4"
                >
                  <div className="bg-indigo-100 p-4 rounded-xl w-fit group-hover:bg-indigo-600 transition-colors">
                    <LayoutDashboard className="w-8 h-8 text-indigo-600 group-hover:text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Teacher Portal</h3>
                    <p className="text-gray-500">Create exams, manage questions, and view student results.</p>
                  </div>
                  <div className="mt-auto flex items-center text-indigo-600 font-semibold gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Enter Dashboard <ChevronRight className="w-4 h-4" />
                  </div>
                </button>

                <button 
                  onClick={() => setRole('student')}
                  className="group bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl hover:border-emerald-500 transition-all text-left flex flex-col gap-4"
                >
                  <div className="bg-emerald-100 p-4 rounded-xl w-fit group-hover:bg-emerald-600 transition-colors">
                    <UserCircle className="w-8 h-8 text-emerald-600 group-hover:text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">Student Portal</h3>
                    <p className="text-gray-500">Take your exams in a secure environment and view your scores instantly.</p>
                  </div>
                  <div className="mt-auto flex items-center text-emerald-600 font-semibold gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Start Exam <ChevronRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            </motion.div>
          ) : role === 'teacher' ? (
            <motion.div
              key="teacher-portal"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <TeacherDashboard />
            </motion.div>
          ) : (
            <motion.div
              key="student-portal"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <StudentPortal 
                onStartExam={(exam, info) => {
                  setActiveExam(exam);
                  setStudentInfo(info);
                }}
                examResult={examResult}
                onReset={() => setExamResult(null)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="mt-auto py-8 text-center text-gray-400 text-sm border-t border-gray-100">
        &copy; {new Date().getFullYear()} EduTest CBT System. All rights reserved.
      </footer>
    </div>
  );
}

