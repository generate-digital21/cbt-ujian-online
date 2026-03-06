import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  Plus, 
  FileText, 
  Users, 
  BarChart3, 
  Trash2, 
  Download, 
  Upload, 
  X, 
  CheckCircle2,
  ChevronRight,
  Clock,
  BookOpen
} from 'lucide-react';
import { Exam, Result, Question } from '../types';

export default function TeacherDashboard() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [newExam, setNewExam] = useState({
    title: '',
    subject: '',
    duration: 60,
    questions: [] as Question[]
  });

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const res = await fetch('/api/exams');
      const data = await res.json();
      setExams(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch exams', error);
    }
  };

  const fetchResults = async (examId: number) => {
    try {
      const res = await fetch(`/api/exams/${examId}/results`);
      const data = await res.json();
      setResults(data);
    } catch (error) {
      console.error('Failed to fetch results', error);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newExam.questions.length === 0) {
      alert("Please add at least one question");
      return;
    }

    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newExam)
      });
      if (res.ok) {
        setShowCreateModal(false);
        setNewExam({ title: '', subject: '', duration: 60, questions: [] });
        fetchExams();
      }
    } catch (error) {
      console.error('Failed to create exam', error);
    }
  };

  const handleDeleteExam = async (id: number) => {
    if (!confirm("Are you sure you want to delete this exam?")) return;
    try {
      await fetch(`/api/exams/${id}`, { method: 'DELETE' });
      fetchExams();
      if (selectedExam?.id === id) setSelectedExam(null);
    } catch (error) {
      console.error('Failed to delete exam', error);
    }
  };

  const addQuestion = () => {
    setNewExam({
      ...newExam,
      questions: [
        ...newExam.questions,
        {
          question_text: '',
          option_a: '',
          option_b: '',
          option_c: '',
          option_d: '',
          option_e: '',
          correct_option: 'a'
        }
      ]
    });
  };

  const updateQuestion = (index: number, field: keyof Question, value: string) => {
    const updated = [...newExam.questions];
    updated[index] = { ...updated[index], [field]: value };
    setNewExam({ ...newExam, questions: updated });
  };

  const removeQuestion = (index: number) => {
    const updated = newExam.questions.filter((_, i) => i !== index);
    setNewExam({ ...newExam, questions: updated });
  };

  const exportToCSV = (exam: Exam, results: Result[]) => {
    const headers = ['Student Name', 'Student ID', 'Score', 'Total Questions', 'Percentage', 'Completed At'];
    const rows = results.map(r => [
      r.student_name,
      r.student_id,
      r.score,
      r.total_questions,
      ((r.score / r.total_questions) * 100).toFixed(2) + '%',
      new Date(r.completed_at).toLocaleString()
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `results_${exam.title.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBulkImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      const importedQuestions: Question[] = [];

      // Skip header if exists
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map(p => p.trim());
        if (parts.length >= 7) {
          importedQuestions.push({
            question_text: parts[0],
            option_a: parts[1],
            option_b: parts[2],
            option_c: parts[3],
            option_d: parts[4],
            option_e: parts[5],
            correct_option: parts[6].toLowerCase()
          });
        }
      }

      setNewExam({
        ...newExam,
        questions: [...newExam.questions, ...importedQuestions]
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold">Teacher Dashboard</h2>
          <p className="text-gray-500">Manage your exams and track student performance.</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-indigo-200"
        >
          <Plus className="w-5 h-5" /> Create New Exam
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Exam List */}
        <div className="lg:col-span-1 space-y-4">
          <div className="flex items-center gap-2 text-gray-400 font-semibold uppercase text-xs tracking-wider">
            <FileText className="w-4 h-4" /> Your Exams
          </div>
          
          {loading ? (
            <div className="animate-pulse space-y-4">
              {[1, 2, 3].map(i => <div key={i} className="h-24 bg-gray-200 rounded-2xl" />)}
            </div>
          ) : exams.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-8 text-center">
              <p className="text-gray-400">No exams created yet.</p>
            </div>
          ) : (
            exams.map(exam => (
              <button
                key={exam.id}
                onClick={() => {
                  setSelectedExam(exam);
                  fetchResults(exam.id);
                }}
                className={`w-full text-left p-5 rounded-2xl border transition-all flex items-center justify-between group ${
                  selectedExam?.id === exam.id 
                    ? 'bg-indigo-50 border-indigo-200 shadow-md' 
                    : 'bg-white border-gray-200 hover:border-indigo-300 hover:shadow-sm'
                }`}
              >
                <div>
                  <h4 className="font-bold text-lg">{exam.title}</h4>
                  <p className="text-sm text-gray-500">{exam.subject} &bull; {exam.duration} mins</p>
                  <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 rounded text-[10px] font-bold text-gray-500 uppercase tracking-tighter">
                    Code: {exam.code}
                  </div>
                </div>
                <ChevronRight className={`w-5 h-5 transition-transform ${selectedExam?.id === exam.id ? 'text-indigo-600 translate-x-1' : 'text-gray-300'}`} />
              </button>
            ))
          )}
        </div>

        {/* Exam Details / Results */}
        <div className="lg:col-span-2">
          {selectedExam ? (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm space-y-8"
            >
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold uppercase">{selectedExam.subject}</span>
                    <span className="text-gray-400 text-sm">{new Date(selectedExam.created_at).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-3xl font-bold">{selectedExam.title}</h3>
                  <div className="flex items-center gap-4 mt-2 text-gray-500">
                    <div className="flex items-center gap-1.5"><Clock className="w-4 h-4" /> {selectedExam.duration} mins</div>
                    <div className="flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> Exam Code: <span className="font-mono font-bold text-indigo-600">{selectedExam.code}</span></div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => exportToCSV(selectedExam, results)}
                    className="p-2.5 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl transition-colors"
                    title="Export Results"
                  >
                    <Download className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => handleDeleteExam(selectedExam.id)}
                    className="p-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-colors"
                    title="Delete Exam"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Analytics */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 text-xs font-bold uppercase mb-1">Total Participants</div>
                  <div className="text-3xl font-bold flex items-center gap-2">
                    <Users className="w-6 h-6 text-indigo-600" /> {results.length}
                  </div>
                </div>
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 text-xs font-bold uppercase mb-1">Average Score</div>
                  <div className="text-3xl font-bold flex items-center gap-2 text-emerald-600">
                    <BarChart3 className="w-6 h-6" /> 
                    {results.length > 0 
                      ? (results.reduce((acc, r) => acc + (r.score / r.total_questions), 0) / results.length * 100).toFixed(1) + '%'
                      : '0%'}
                  </div>
                </div>
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
                  <div className="text-gray-400 text-xs font-bold uppercase mb-1">Highest Score</div>
                  <div className="text-3xl font-bold flex items-center gap-2 text-indigo-600">
                    <CheckCircle2 className="w-6 h-6" />
                    {results.length > 0 
                      ? Math.max(...results.map(r => (r.score / r.total_questions) * 100)).toFixed(1) + '%'
                      : '0%'}
                  </div>
                </div>
              </div>

              {/* Results Table */}
              <div className="space-y-4">
                <h4 className="font-bold text-xl flex items-center gap-2">
                  <Users className="w-5 h-5 text-indigo-600" /> Student Results
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-gray-400 text-xs font-bold uppercase border-b border-gray-100">
                        <th className="pb-4 font-bold">Student</th>
                        <th className="pb-4 font-bold">ID</th>
                        <th className="pb-4 font-bold">Score</th>
                        <th className="pb-4 font-bold">Percentage</th>
                        <th className="pb-4 font-bold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {results.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-gray-400">No results yet.</td>
                        </tr>
                      ) : (
                        results.map(result => {
                          const percentage = (result.score / result.total_questions) * 100;
                          return (
                            <tr key={result.id} className="group hover:bg-gray-50 transition-colors">
                              <td className="py-4 font-semibold">{result.student_name}</td>
                              <td className="py-4 text-gray-500 font-mono text-sm">{result.student_id}</td>
                              <td className="py-4 font-bold">{result.score} / {result.total_questions}</td>
                              <td className="py-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div 
                                      className={`h-full transition-all ${percentage >= 70 ? 'bg-emerald-500' : percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                                      style={{ width: `${percentage}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-bold">{percentage.toFixed(0)}%</span>
                                </div>
                              </td>
                              <td className="py-4">
                                {percentage >= 40 ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold uppercase">Passed</span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold uppercase">Failed</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-gray-200 p-12 text-center">
              <div className="bg-gray-50 p-6 rounded-full mb-4">
                <FileText className="w-12 h-12 text-gray-300" />
              </div>
              <h3 className="text-xl font-bold text-gray-400">Select an exam to view details</h3>
              <p className="text-gray-400 max-w-xs mt-2">Choose an exam from the left sidebar to see analytics, student results, and management options.</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Exam Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-2xl font-bold">Create New Exam</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateExam} className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-500 uppercase">Exam Title</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. Midterm Examination"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                    value={newExam.title}
                    onChange={e => setNewExam({ ...newExam, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-500 uppercase">Subject</label>
                  <input 
                    required
                    type="text" 
                    placeholder="e.g. Mathematics"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                    value={newExam.subject}
                    onChange={e => setNewExam({ ...newExam, subject: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-gray-500 uppercase">Duration (Minutes)</label>
                  <input 
                    required
                    type="number" 
                    min="1"
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition-all"
                    value={newExam.duration}
                    onChange={e => setNewExam({ ...newExam, duration: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-xl font-bold flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-indigo-600" /> Questions ({newExam.questions.length})
                  </h4>
                  <div className="flex gap-2">
                    <label className="cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-600 px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-all" title="CSV Format: Question, Option A, Option B, Option C, Option D, Option E, Correct Key (a-e)">
                      <Upload className="w-4 h-4" /> Bulk Import (CSV)
                      <input type="file" accept=".csv" className="hidden" onChange={handleBulkImport} />
                    </label>
                    <button 
                      type="button"
                      onClick={addQuestion}
                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 transition-all"
                    >
                      <Plus className="w-4 h-4" /> Add Question
                    </button>
                  </div>
                </div>

                <div className="space-y-6">
                  {newExam.questions.map((q, idx) => (
                    <div key={idx} className="p-6 bg-gray-50 rounded-2xl border border-gray-100 space-y-4 relative group">
                      <button 
                        type="button"
                        onClick={() => removeQuestion(idx)}
                        className="absolute top-4 right-4 p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      
                      <div className="flex gap-4">
                        <span className="flex-shrink-0 w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                          {idx + 1}
                        </span>
                        <div className="flex-1 space-y-4">
                          <textarea 
                            required
                            placeholder="Type your question here..."
                            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-indigo-500 outline-none transition-all min-h-[80px]"
                            value={q.question_text}
                            onChange={e => updateQuestion(idx, 'question_text', e.target.value)}
                          />
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(['a', 'b', 'c', 'd', 'e'] as const).map(opt => (
                              <div key={opt} className="flex items-center gap-3">
                                <span className="font-bold text-gray-400 uppercase">{opt}.</span>
                                <input 
                                  required
                                  type="text" 
                                  placeholder={`Option ${opt.toUpperCase()}`}
                                  className="flex-1 px-4 py-2 rounded-xl border border-gray-200 focus:border-indigo-500 outline-none transition-all text-sm"
                                  value={q[`option_${opt}` as keyof Question] as string}
                                  onChange={e => updateQuestion(idx, `option_${opt}` as keyof Question, e.target.value)}
                                />
                              </div>
                            ))}
                          </div>

                          <div className="flex items-center gap-3 pt-2">
                            <label className="text-sm font-bold text-gray-500 uppercase">Correct Answer:</label>
                            <div className="flex gap-2">
                              {(['a', 'b', 'c', 'd', 'e'] as const).map(opt => (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => updateQuestion(idx, 'correct_option', opt)}
                                  className={`w-8 h-8 rounded-lg font-bold text-sm transition-all ${
                                    q.correct_option === opt 
                                      ? 'bg-indigo-600 text-white shadow-md scale-110' 
                                      : 'bg-white border border-gray-200 text-gray-400 hover:border-indigo-300'
                                  }`}
                                >
                                  {opt.toUpperCase()}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </form>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-4">
              <button 
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-6 py-2.5 rounded-xl font-bold text-gray-500 hover:bg-gray-200 transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={handleCreateExam}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-indigo-200"
              >
                Publish Exam
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
