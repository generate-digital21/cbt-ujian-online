import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  UserCircle, 
  Key, 
  ChevronRight, 
  AlertCircle, 
  CheckCircle2, 
  Trophy,
  ArrowLeft,
  BookOpen
} from 'lucide-react';
import { Exam } from '../types';

interface StudentPortalProps {
  onStartExam: (exam: Exam, studentInfo: { name: string; id: string }) => void;
  examResult: { score: number; total: number } | null;
  onReset: () => void;
}

export default function StudentPortal({ onStartExam, examResult, onReset }: StudentPortalProps) {
  const [studentInfo, setStudentInfo] = useState({ name: '', id: '' });
  const [examCode, setExamCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentInfo.name || !studentInfo.id || !examCode) {
      setError('Please fill in all fields');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`/api/exams/${examCode.toUpperCase()}`);
      if (!res.ok) {
        throw new Error('Invalid exam code or exam not found');
      }
      const exam = await res.json();
      onStartExam(exam, studentInfo);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (examResult) {
    const percentage = (examResult.score / examResult.total) * 100;
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md mx-auto bg-white rounded-3xl border border-gray-200 p-10 shadow-xl text-center space-y-8"
      >
        <div className="relative inline-block">
          <div className={`p-6 rounded-full ${percentage >= 40 ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
            <Trophy className="w-16 h-16" />
          </div>
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring' }}
            className="absolute -top-2 -right-2 bg-indigo-600 text-white p-2 rounded-full shadow-lg"
          >
            <CheckCircle2 className="w-6 h-6" />
          </motion.div>
        </div>

        <div className="space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight">Exam Completed!</h2>
          <p className="text-gray-500">Great job, {studentInfo.name}. Your results are in.</p>
        </div>

        <div className="bg-gray-50 p-8 rounded-2xl border border-gray-100 space-y-4">
          <div className="text-5xl font-black text-indigo-600">
            {examResult.score} <span className="text-2xl text-gray-300 font-normal">/ {examResult.total}</span>
          </div>
          <div className="flex items-center gap-2 justify-center">
            <div className="w-full max-w-[200px] h-3 bg-gray-200 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className={`h-full ${percentage >= 70 ? 'bg-emerald-500' : percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
              />
            </div>
            <span className="font-bold text-lg">{percentage.toFixed(0)}%</span>
          </div>
          <div className={`text-sm font-bold uppercase tracking-widest ${percentage >= 40 ? 'text-emerald-600' : 'text-red-600'}`}>
            {percentage >= 40 ? 'Status: Passed' : 'Status: Failed'}
          </div>
        </div>

        <button 
          onClick={onReset}
          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
        >
          <ArrowLeft className="w-5 h-5" /> Back to Portal
        </button>
      </motion.div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-3xl border border-gray-200 p-10 shadow-xl space-y-8"
      >
        <div className="text-center space-y-2">
          <div className="bg-emerald-100 p-4 rounded-2xl w-fit mx-auto mb-4">
            <BookOpen className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight">Student Login</h2>
          <p className="text-gray-500">Enter your details and exam code to begin.</p>
        </div>

        <form onSubmit={handleStart} className="space-y-6">
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-red-50 text-red-600 p-4 rounded-xl text-sm font-medium flex items-center gap-2 border border-red-100"
            >
              <AlertCircle className="w-5 h-5" /> {error}
            </motion.div>
          )}

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
              <div className="relative">
                <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  required
                  type="text" 
                  placeholder="e.g. John Doe"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 outline-none transition-all"
                  value={studentInfo.name}
                  onChange={e => setStudentInfo({ ...studentInfo, name: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Student ID</label>
              <div className="relative">
                <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input 
                  required
                  type="text" 
                  placeholder="e.g. STU12345"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 outline-none transition-all"
                  value={studentInfo.id}
                  onChange={e => setStudentInfo({ ...studentInfo, id: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Exam Code</label>
              <input 
                required
                type="text" 
                placeholder="Enter 6-digit code"
                className="w-full px-4 py-4 rounded-2xl border border-gray-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50 outline-none transition-all text-center font-mono font-bold text-2xl tracking-[0.5em] uppercase"
                maxLength={6}
                value={examCode}
                onChange={e => setExamCode(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 group"
          >
            {loading ? 'Verifying...' : 'Start Examination'}
            {!loading && <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
          </button>
        </form>

        <div className="text-center">
          <p className="text-xs text-gray-400 px-4">
            By starting the exam, you agree to follow the examination rules. Your activity will be monitored for security purposes.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
