import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, 
  Shield, 
  AlertTriangle, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  Flag,
  Maximize,
  XCircle,
  HelpCircle,
  LogOut
} from 'lucide-react';
import { Exam, Question } from '../types';

interface ExamInterfaceProps {
  exam: Exam;
  studentInfo: { name: string; id: string };
  onComplete: (score: number, total: number) => void;
  onCancel: () => void;
}

export default function ExamInterface({ exam, studentInfo, onComplete, onCancel }: ExamInterfaceProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(exam.duration * 60);
  const [warnings, setWarnings] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showWarning, setShowWarning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [randomizedQuestions, setRandomizedQuestions] = useState<Question[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);

  // Randomize questions and options on mount
  useEffect(() => {
    if (exam.questions) {
      const shuffled = exam.questions.map(q => {
        const options = [
          { key: 'a', text: q.option_a },
          { key: 'b', text: q.option_b },
          { key: 'c', text: q.option_c },
          { key: 'd', text: q.option_d },
          { key: 'e', text: q.option_e },
        ];
        const shuffledOptions = [...options].sort(() => Math.random() - 0.5);
        
        return {
          ...q,
          option_a: shuffledOptions[0].text,
          option_b: shuffledOptions[1].text,
          option_c: shuffledOptions[2].text,
          option_d: shuffledOptions[3].text,
          option_e: shuffledOptions[4].text,
          _optionMap: {
            a: shuffledOptions[0].key,
            b: shuffledOptions[1].key,
            c: shuffledOptions[2].key,
            d: shuffledOptions[3].key,
            e: shuffledOptions[4].key,
          }
        } as any;
      }).sort(() => Math.random() - 0.5);
      
      setRandomizedQuestions(shuffled);
    }
  }, [exam.questions]);

  // Timer logic
  useEffect(() => {
    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }
    const timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  // Anti-cheat: Fullscreen enforcement
  const enterFullscreen = () => {
    if (containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen();
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Anti-cheat: Tab switch / Window blur detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleViolation();
      }
    };

    const handleBlur = () => {
      handleViolation();
    };

    window.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [warnings]);

  const handleViolation = useCallback(() => {
    if (isSubmitting) return;
    
    const newWarnings = warnings + 1;
    setWarnings(newWarnings);
    setShowWarning(true);

    if (newWarnings >= 3) {
      handleSubmit();
    }
  }, [warnings, isSubmitting]);

  // Anti-cheat: Disable right-click, copy, paste, text selection
  useEffect(() => {
    const preventDefault = (e: Event) => e.preventDefault();
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('copy', preventDefault);
    document.addEventListener('paste', preventDefault);
    document.addEventListener('selectstart', preventDefault);

    // Prevent refresh
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('copy', preventDefault);
      document.removeEventListener('paste', preventDefault);
      document.removeEventListener('selectstart', preventDefault);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Map answers back to original keys
    const mappedAnswers: Record<number, string> = {};
    randomizedQuestions.forEach(q => {
      const studentChoice = answers[q.id!];
      if (studentChoice) {
        mappedAnswers[q.id!] = (q as any)._optionMap[studentChoice];
      }
    });

    try {
      const res = await fetch('/api/results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examId: exam.id,
          studentName: studentInfo.name,
          studentId: studentInfo.id,
          answers: mappedAnswers
        })
      });
      const data = await res.json();
      
      // Exit fullscreen before completing
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
      
      onComplete(data.score, data.total);
    } catch (error) {
      console.error('Submission failed', error);
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (randomizedQuestions.length === 0) return null;

  const currentQuestion = randomizedQuestions[currentIdx];

  return (
    <div ref={containerRef} className="fixed inset-0 bg-[#F8F9FA] z-[200] flex flex-col overflow-hidden select-none">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <Shield className="text-white w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">{exam.title}</h1>
          </div>
          <div className="h-6 w-px bg-gray-200" />
          <div className="flex items-center gap-2 text-gray-500">
            <Clock className={`w-5 h-5 ${timeLeft < 300 ? 'text-red-500 animate-pulse' : ''}`} />
            <span className={`font-mono font-bold text-xl ${timeLeft < 300 ? 'text-red-600' : 'text-gray-700'}`}>
              {formatTime(timeLeft)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-xl">
            <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 font-bold text-xs">
              {studentInfo.name.charAt(0)}
            </div>
            <div className="text-left">
              <div className="text-xs font-bold text-gray-400 uppercase leading-none">{studentInfo.id}</div>
              <div className="text-sm font-bold text-gray-700">{studentInfo.name}</div>
            </div>
          </div>
          <button 
            onClick={() => {
              if (confirm("Are you sure you want to submit your exam now?")) {
                handleSubmit();
              }
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-indigo-100"
          >
            Submit Exam
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-12">
          <div className="max-w-3xl mx-auto space-y-12">
            {/* Question Card */}
            <motion.div 
              key={currentIdx}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white rounded-3xl border border-gray-200 p-10 shadow-sm space-y-8"
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-lg">
                    {currentIdx + 1}
                  </span>
                  <span className="text-gray-400 font-bold uppercase tracking-widest text-sm">Question</span>
                </div>
                <button 
                  onClick={() => setFlagged({ ...flagged, [currentIdx]: !flagged[currentIdx] })}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-all ${
                    flagged[currentIdx] 
                      ? 'bg-amber-100 text-amber-600' 
                      : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
                  }`}
                >
                  <Flag className={`w-4 h-4 ${flagged[currentIdx] ? 'fill-amber-600' : ''}`} />
                  {flagged[currentIdx] ? 'Flagged for Review' : 'Flag for Review'}
                </button>
              </div>

              <div className="text-2xl font-bold leading-relaxed text-gray-800">
                {currentQuestion.question_text}
              </div>

              <div className="space-y-4">
                {(['a', 'b', 'c', 'd', 'e'] as const).map(opt => (
                  <button
                    key={opt}
                    onClick={() => setAnswers({ ...answers, [currentQuestion.id!]: opt })}
                    className={`w-full text-left p-6 rounded-2xl border-2 transition-all flex items-center gap-4 group ${
                      answers[currentQuestion.id!] === opt 
                        ? 'bg-indigo-50 border-indigo-600 shadow-md' 
                        : 'bg-white border-gray-100 hover:border-indigo-200'
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold uppercase transition-all ${
                      answers[currentQuestion.id!] === opt 
                        ? 'bg-indigo-600 text-white' 
                        : 'bg-gray-100 text-gray-400 group-hover:bg-indigo-100 group-hover:text-indigo-600'
                    }`}>
                      {opt}
                    </div>
                    <span className={`text-lg font-semibold ${answers[currentQuestion.id!] === opt ? 'text-indigo-900' : 'text-gray-600'}`}>
                      {currentQuestion[`option_${opt}` as keyof Question]}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>

            {/* Navigation Buttons */}
            <div className="flex justify-between items-center">
              <button 
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx(prev => prev - 1)}
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-200 disabled:opacity-30 transition-all"
              >
                <ChevronLeft className="w-5 h-5" /> Previous Question
              </button>
              <button 
                disabled={currentIdx === randomizedQuestions.length - 1}
                onClick={() => setCurrentIdx(prev => prev + 1)}
                className="flex items-center gap-2 px-8 py-3 bg-white border border-gray-200 rounded-xl font-bold text-indigo-600 hover:border-indigo-600 transition-all shadow-sm"
              >
                Next Question <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </main>

        {/* Sidebar Navigation */}
        <aside className="w-80 bg-white border-l border-gray-200 p-8 overflow-y-auto space-y-8">
          <div className="space-y-4">
            <h4 className="font-bold text-gray-400 uppercase text-xs tracking-widest flex items-center gap-2">
              <HelpCircle className="w-4 h-4" /> Question Navigator
            </h4>
            <div className="grid grid-cols-5 gap-2">
              {randomizedQuestions.map((q, idx) => {
                const isAnswered = !!answers[q.id!];
                const isFlagged = flagged[idx];
                const isCurrent = currentIdx === idx;
                
                return (
                  <button
                    key={idx}
                    onClick={() => setCurrentIdx(idx)}
                    className={`aspect-square rounded-lg font-bold text-sm transition-all relative ${
                      isCurrent 
                        ? 'bg-indigo-600 text-white shadow-lg ring-2 ring-indigo-200 ring-offset-2' 
                        : isFlagged
                        ? 'bg-amber-100 text-amber-600 border border-amber-200'
                        : isAnswered
                        ? 'bg-emerald-100 text-emerald-600 border border-emerald-200'
                        : 'bg-gray-50 text-gray-400 border border-gray-100 hover:border-indigo-200'
                    }`}
                  >
                    {idx + 1}
                    {isAnswered && !isCurrent && (
                      <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-500 rounded-full border-2 border-white" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-gray-400 uppercase text-xs tracking-widest flex items-center gap-2">
              <Shield className="w-4 h-4" /> Security Status
            </h4>
            <div className="space-y-3">
              <div className={`flex items-center justify-between p-3 rounded-xl border ${isFullscreen ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                <div className="flex items-center gap-2 text-sm font-bold">
                  {isFullscreen ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  Fullscreen Mode
                </div>
                {!isFullscreen && (
                  <button onClick={enterFullscreen} className="text-[10px] bg-red-600 text-white px-2 py-1 rounded font-bold uppercase">Enable</button>
                )}
              </div>
              <div className={`flex items-center justify-between p-3 rounded-xl border ${warnings === 0 ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : warnings === 1 ? 'bg-amber-50 border-amber-100 text-amber-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                <div className="flex items-center gap-2 text-sm font-bold">
                  <AlertTriangle className="w-4 h-4" />
                  Warnings: {warnings} / 3
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-100">
            <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 space-y-2">
              <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Exam Progress</div>
              <div className="flex items-center justify-between text-sm font-bold text-indigo-900">
                <span>{Object.keys(answers).length} of {randomizedQuestions.length}</span>
                <span>{Math.round((Object.keys(answers).length / randomizedQuestions.length) * 100)}%</span>
              </div>
              <div className="w-full h-2 bg-indigo-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-indigo-600 transition-all duration-500"
                  style={{ width: `${(Object.keys(answers).length / randomizedQuestions.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Warning Modal */}
      <AnimatePresence>
        {showWarning && (
          <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white max-w-md w-full rounded-3xl p-10 text-center space-y-6 shadow-2xl"
            >
              <div className="bg-red-100 p-6 rounded-full w-fit mx-auto">
                <AlertTriangle className="w-16 h-16 text-red-600" />
              </div>
              <div className="space-y-2">
                <h3 className="text-3xl font-black text-red-600">SECURITY ALERT</h3>
                <p className="text-gray-500 font-medium">
                  You have switched tabs or left the exam window. This is a violation of exam rules.
                </p>
              </div>
              <div className="bg-red-50 p-6 rounded-2xl border border-red-100">
                <div className="text-sm font-bold text-red-400 uppercase mb-1">Warning Count</div>
                <div className="text-5xl font-black text-red-600">{warnings} <span className="text-2xl text-red-300 font-normal">/ 3</span></div>
                <p className="text-xs text-red-400 mt-2 font-bold uppercase tracking-widest">3 warnings = Automatic Submission</p>
              </div>
              <button 
                onClick={() => {
                  setShowWarning(false);
                  enterFullscreen();
                }}
                className="w-full bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-red-200 flex items-center justify-center gap-2"
              >
                Return to Exam <Maximize className="w-5 h-5" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fullscreen Required Overlay */}
      {!isFullscreen && !showWarning && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-4 bg-indigo-900/90 backdrop-blur-lg">
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-center space-y-8 max-w-lg"
          >
            <div className="bg-white/10 p-8 rounded-full w-fit mx-auto">
              <Maximize className="w-20 h-20 text-white" />
            </div>
            <div className="space-y-4">
              <h2 className="text-4xl font-black text-white tracking-tight">Fullscreen Required</h2>
              <p className="text-indigo-100 text-lg">To ensure exam integrity, you must remain in fullscreen mode at all times. Exiting fullscreen will trigger a warning.</p>
            </div>
            <button 
              onClick={enterFullscreen}
              className="bg-white text-indigo-900 px-12 py-5 rounded-2xl font-black text-xl hover:scale-105 transition-all shadow-2xl"
            >
              Enter Fullscreen Mode
            </button>
          </motion.div>
        </div>
      )}

      {/* Submitting Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 z-[400] bg-white flex flex-col items-center justify-center space-y-6">
          <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <div className="text-center">
            <h3 className="text-2xl font-bold">Submitting Exam...</h3>
            <p className="text-gray-500">Please wait while we secure your results.</p>
          </div>
        </div>
      )}
    </div>
  );
}
