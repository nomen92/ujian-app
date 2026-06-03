'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Clock,
  Shield,
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Lock,
  LogOut,
  Eye,
  BarChart3,
  Users,
  RefreshCw,
  Home,
  ArrowRight,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface StudentInfo {
  id: string;
  name: string;
  examStarted: boolean;
  examFinished: boolean;
  currentAttempt: number;
  totalAttempts: number;
  hasPreviousAttempt: boolean;
}

interface ExamQuestionData {
  id: string;
  orderIndex: number;
  optionOrder: string[];
  isOpened: boolean;
  answered: boolean;
  studentAnswer: string | null;
  openedAt: string | null;
  question: {
    id: string;
    no: number;
    soal: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    optionE: string;
  };
}

interface ExamConfig {
  totalQuestions: number;
  durationMinutes: number;
  minViewSeconds: number;
}

interface ExamResult {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  score: number;
}

interface AttemptData {
  attempt: number;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  score: number;
  answers: {
    orderIndex: number;
    soal: string;
    studentAnswer: string | null;
    originalAnswer: string | null;
    kunci: string;
    isCorrect: boolean;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    optionE: string;
    pembahasan: string | null;
  }[];
}

interface AdminResult {
  id: string;
  name: string;
  examStarted: boolean;
  examFinished: boolean;
  startedAt: string | null;
  finishedAt: string | null;
  timeRemaining: number | null;
  tabSwitches: number;
  currentAttempt: number;
  totalAttempts: number;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  score: number;
  answers: {
    orderIndex: number;
    soal: string;
    studentAnswer: string | null;
    originalAnswer: string | null;
    kunci: string;
    isCorrect: boolean;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    optionE: string;
    pembahasan: string | null;
  }[];
  attemptHistory: AttemptData[];
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = 'ujian_student_id';
const ADMIN_PASSWORD = 'admin2024';
const MAX_TAB_SWITCHES = 3;

/* ------------------------------------------------------------------ */
/*  Helper                                                             */
/* ------------------------------------------------------------------ */

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/* ================================================================== */
/*  Main Component                                                     */
/* ================================================================== */

export default function ExamApp() {
  /* ---- Screen State ---- */
  const [screen, setScreen] = useState<'login' | 'exam' | 'result' | 'admin'>('login');

  /* ---- Login State ---- */
  const [students, setStudents] = useState<StudentInfo[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [loginLoading, setLoginLoading] = useState(false);

  /* ---- Exam State ---- */
  const [examQuestions, setExamQuestions] = useState<ExamQuestionData[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [config, setConfig] = useState<ExamConfig>({ totalQuestions: 50, durationMinutes: 90, minViewSeconds: 60 });
  const [studentId, setStudentId] = useState<string>('');
  const [studentName, setStudentName] = useState<string>('');
  const [questionTimer, setQuestionTimer] = useState(0);
  const [canNavigate, setCanNavigate] = useState(true);
  const [tabSwitchWarning, setTabSwitchWarning] = useState(false);
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [autoSubmitReason, setAutoSubmitReason] = useState<string>('');

  /* ---- Admin State ---- */
  const [adminResults, setAdminResults] = useState<AdminResult[]>([]);
  const [adminAuthed, setAdminAuthed] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [selectedAdminStudent, setSelectedAdminStudent] = useState<AdminResult | null>(null);
  const [adminLoading, setAdminLoading] = useState(false);

  /* ---- Refs ---- */
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const questionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveTimeRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Ref to avoid stale closures in auto-submit
  const studentIdRef = useRef<string>('');
  const timeRemainingRef = useRef<number>(0);

  /* ================================================================ */
  /*  Data Fetching                                                    */
  /* ================================================================ */

  const fetchStudents = useCallback(async () => {
    const res = await fetch('/api/students');
    const data = await res.json();
    setStudents(data);
  }, []);

  const fetchAdminResults = useCallback(async () => {
    setAdminLoading(true);
    const res = await fetch('/api/admin/results');
    const data = await res.json();
    setAdminResults(data);
    setAdminLoading(false);
  }, []);

  /* ================================================================ */
  /*  Question Timer (imperative — NOT in useEffect)                   */
  /*  This is started/stopped directly by handleOpenQuestion.          */
  /*  Answer changes do NOT affect this timer.                         */
  /* ================================================================ */

  const startQuestionTimer = useCallback((seconds: number) => {
    // Clear any existing question timer first
    if (questionTimerRef.current) {
      clearInterval(questionTimerRef.current);
      questionTimerRef.current = null;
    }

    setCanNavigate(false);
    setQuestionTimer(seconds);

    questionTimerRef.current = setInterval(() => {
      setQuestionTimer((prev) => {
        if (prev <= 1) {
          setCanNavigate(true);
          if (questionTimerRef.current) {
            clearInterval(questionTimerRef.current);
            questionTimerRef.current = null;
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const stopQuestionTimer = useCallback(() => {
    if (questionTimerRef.current) {
      clearInterval(questionTimerRef.current);
      questionTimerRef.current = null;
    }
    setCanNavigate(true);
    setQuestionTimer(0);
  }, []);

  /* ================================================================ */
  /*  Effects                                                          */
  /* ================================================================ */

  // Load students on mount
  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  // Check if student already has active session
  useEffect(() => {
    const savedId = localStorage.getItem(STORAGE_KEY);
    if (savedId && students.length > 0) {
      const student = students.find((s) => s.id === savedId);
      if (student && student.examStarted && !student.examFinished) {
        setSelectedStudentId(savedId);
      }
    }
  }, [students]);

  // Main exam timer (90 minutes countdown)
  useEffect(() => {
    if (screen !== 'exam') return;

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          // Auto-submit — use refs to get latest values
          setAutoSubmitReason('Waktu ujian telah habis!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [screen]);

  // Keep refs in sync
  useEffect(() => {
    studentIdRef.current = studentId;
    timeRemainingRef.current = timeRemaining;
  }, [studentId, timeRemaining]);

  // Auto-submit when reason is set
  useEffect(() => {
    if (autoSubmitReason && screen === 'exam') {
      handleAutoSubmit(autoSubmitReason);
    }
  }, [autoSubmitReason]);

  // Save time remaining periodically
  useEffect(() => {
    if (screen !== 'exam') return;

    saveTimeRef.current = setInterval(() => {
      if (studentId) {
        fetch('/api/exam/save-time', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId, timeRemaining }),
        });
      }
    }, 30000);

    return () => {
      if (saveTimeRef.current) clearInterval(saveTimeRef.current);
    };
  }, [screen, studentId, timeRemaining]);

  // Tab visibility detection (lockdown) — enhanced
  useEffect(() => {
    if (screen !== 'exam') return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Tab is hidden — student switched away
        setTabSwitchCount((prev) => {
          const newCount = prev + 1;
          if (newCount >= MAX_TAB_SWITCHES) {
            setAutoSubmitReason(`Ujian dikumpulkan otomatis karena Anda berpindah tab ${newCount} kali!`);
          }
          return newCount;
        });
        setTabSwitchWarning(true);

        // Log to server
        fetch('/api/exam/tab-switch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: studentIdRef.current }),
        });
      } else {
        // Tab is visible again — re-enter fullscreen
        try {
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        } catch {
          // ignore
        }
      }
    };

    // Prevent leaving page entirely
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Ujian masih berlangsung! Yakin ingin keluar?';
      return e.returnValue;
    };

    // Detect window blur (could be Alt+Tab or clicking outside)
    const handleBlur = () => {
      setTabSwitchCount((prev) => {
        const newCount = prev + 1;
        if (newCount >= MAX_TAB_SWITCHES) {
          setAutoSubmitReason(`Ujian dikumpulkan otomatis karena Anda berpindah dari halaman ujian ${newCount} kali!`);
        }
        return newCount;
      });
      setTabSwitchWarning(true);

      fetch('/api/exam/tab-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: studentIdRef.current }),
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);
    // Only use blur on the window, not on individual elements
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('blur', handleBlur);
    };
  }, [screen]);

  // Prevent key shortcuts
  useEffect(() => {
    if (screen !== 'exam') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent Ctrl+C, Ctrl+V, Ctrl+U, F12, Ctrl+T, Ctrl+N, Ctrl+W, Alt+Tab, etc.
      if (
        (e.ctrlKey && (e.key === 'c' || e.key === 'v' || e.key === 'u' || e.key === 't' || e.key === 'n' || e.key === 'w' || e.key === 'a' || e.key === 'p' || e.key === 's')) ||
        e.key === 'F12' ||
        e.key === 'F5' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C' || e.key === 'K')) ||
        (e.altKey && (e.key === 'Tab' || e.key === 'F4'))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
      // Prevent Escape (fullscreen exit)
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true); // Use capture phase
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [screen]);

  // Prevent right-click
  useEffect(() => {
    if (screen !== 'exam') return;

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handleSelectStart = (e: Event) => {
      e.preventDefault();
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('selectstart', handleSelectStart);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('selectstart', handleSelectStart);
    };
  }, [screen]);

  // Prevent fullscreen exit
  useEffect(() => {
    if (screen !== 'exam') return;

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && screen === 'exam') {
        // Student exited fullscreen — try to re-enter
        try {
          document.documentElement.requestFullscreen().catch(() => {});
        } catch {
          // ignore
        }
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [screen]);

  // Cleanup question timer on unmount
  useEffect(() => {
    return () => {
      if (questionTimerRef.current) {
        clearInterval(questionTimerRef.current);
      }
    };
  }, []);

  /* ================================================================ */
  /*  Handlers                                                         */
  /* ================================================================ */

  const handleStartExam = async () => {
    if (!selectedStudentId) return;
    setLoginLoading(true);

    try {
      const res = await fetch('/api/exam/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: selectedStudentId }),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Gagal memulai ujian');
        setLoginLoading(false);
        return;
      }

      setStudentId(data.student.id);
      setStudentName(data.student.name);
      setExamQuestions(data.examQuestions);
      setTimeRemaining(data.timeRemaining);
      setConfig(data.config);
      localStorage.setItem(STORAGE_KEY, data.student.id);

      // Start question timer for the first question (if not already opened)
      if (data.examQuestions.length > 0 && !data.examQuestions[0].isOpened) {
        // Will be handled by initial navigation
      }

      // Enter fullscreen
      try {
        await document.documentElement.requestFullscreen();
      } catch {
        // Fullscreen may not be supported
      }

      setScreen('exam');

      // Start timer for first question if it's new
      if (data.examQuestions.length > 0 && !data.examQuestions[0].isOpened) {
        // Use setTimeout to ensure state is set before starting timer
        setTimeout(() => {
          startQuestionTimer(data.config.minViewSeconds);
        }, 100);
      }
    } catch (error) {
      alert('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleOpenQuestion = useCallback(
    (idx: number) => {
      // Already on this question — do nothing
      if (idx === currentIdx) return;

      const targetQ = examQuestions[idx];
      if (!targetQ) return;

      // If 1-minute lock is active, only allow navigation to already-opened questions.
      // Unopened questions are blocked until the timer expires.
      if (!canNavigate && !targetQ.isOpened) return;

      const isFirstVisit = !targetQ.isOpened;

      // Mark as opened on server (fire and forget)
      if (isFirstVisit) {
        fetch('/api/exam/visit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId, examQuestionId: targetQ.id }),
        });
      }

      // Update local state — mark as opened
      setExamQuestions((prev) =>
        prev.map((q, i) => (i === idx ? { ...q, isOpened: true } : q))
      );

      setCurrentIdx(idx);

      // Handle timer: only start for first-visit questions
      if (isFirstVisit) {
        // New question — start 1-minute timer
        startQuestionTimer(config.minViewSeconds);
      } else {
        // Already opened — no timer needed, stop any running timer and unlock
        stopQuestionTimer();
      }
    },
    [examQuestions, studentId, canNavigate, currentIdx, config.minViewSeconds, startQuestionTimer, stopQuestionTimer]
  );

  const handleAnswer = async (answer: string) => {
    const eq = examQuestions[currentIdx];
    if (!eq) return;

    // Optimistic update — this does NOT affect the question timer
    setExamQuestions((prev) =>
      prev.map((q, i) =>
        i === currentIdx ? { ...q, studentAnswer: answer, answered: true } : q
      )
    );

    // Save to server
    await fetch('/api/exam/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, examQuestionId: eq.id, answer }),
    });
  };

  const handleSubmit = async () => {
    setSubmitLoading(true);

    // Stop all timers
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearInterval(questionTimerRef.current);

    try {
      const res = await fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId, timeRemaining }),
      });

      const data = await res.json();

      if (data.success) {
        setResult(data.result);
        setScreen('result');

        // Exit fullscreen
        try {
          if (document.fullscreenElement) {
            await document.exitFullscreen();
          }
        } catch {
          // ignore
        }

        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      alert('Gagal mengumpulkan ujian. Silakan coba lagi.');
    } finally {
      setSubmitLoading(false);
      setConfirmSubmit(false);
    }
  };

  const handleAutoSubmit = async (reason: string) => {
    setSubmitLoading(true);

    // Stop all timers
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearInterval(questionTimerRef.current);

    try {
      const res = await fetch('/api/exam/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentId: studentIdRef.current, timeRemaining: 0 }),
      });

      const data = await res.json();

      if (data.success) {
        setResult(data.result);
        setAutoSubmitReason(reason);
        setScreen('result');

        try {
          if (document.fullscreenElement) {
            await document.exitFullscreen();
          }
        } catch {
          // ignore
        }

        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleAdminLogin = () => {
    if (adminPassword === ADMIN_PASSWORD) {
      setAdminAuthed(true);
      fetchAdminResults();
    } else {
      alert('Password admin salah!');
    }
  };

  const handleResetExam = async (sId: string) => {
    if (!confirm('Apakah Anda yakin ingin mereset ujian siswa ini? Semua data percobaan akan dihapus.')) return;

    await fetch('/api/exam/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: sId }),
    });

    fetchAdminResults();
    fetchStudents();
  };

  const handleReopenExam = async (sId: string, studentName: string) => {
    if (!confirm(`Buka ulang akses ujian untuk ${studentName}?\n\nData percobaan sebelumnya tetap tersimpan. Siswa akan mengerjakan ujian baru dengan soal yang diacak ulang.`)) return;

    const res = await fetch('/api/exam/reopen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: sId }),
    });

    const data = await res.json();

    if (res.ok) {
      alert(`Berhasil! Ujian dibuka ulang untuk percobaan ke-${data.newAttempt}.`);
    } else {
      alert(data.error || 'Gagal membuka ulang ujian.');
    }

    fetchAdminResults();
    fetchStudents();
  };

  /* ================================================================ */
  /*  Render: Login Screen                                             */
  /* ================================================================ */

  const renderLogin = () => (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-xl border-0">
        <CardHeader className="text-center pb-2">
          <div className="w-20 h-20 bg-emerald-600 rounded-full mx-auto mb-4 flex items-center justify-center">
            <Shield className="w-10 h-10 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold text-emerald-800">
            Ujian Agama Katolik
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Kelas X — SMK Santo Petrus
          </p>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label className="text-sm font-semibold text-gray-700">Pilih Nama Anda:</Label>
            <div className="max-h-72 overflow-y-auto space-y-1 border rounded-lg p-2 bg-gray-50">
              {students
                .filter((s) => !s.examFinished)
                .map((s) => (
                  <label
                    key={s.id}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedStudentId === s.id
                        ? 'bg-emerald-100 ring-2 ring-emerald-500'
                        : 'hover:bg-gray-100'
                    } ${s.examStarted ? 'opacity-70' : ''}`}
                  >
                    <input
                      type="radio"
                      name="student"
                      value={s.id}
                      checked={selectedStudentId === s.id}
                      onChange={() => setSelectedStudentId(s.id)}
                      className="accent-emerald-600"
                    />
                    <span className="text-sm font-medium">{s.name}</span>
                    {s.examStarted && !s.hasPreviousAttempt && (
                      <Badge variant="secondary" className="ml-auto text-xs bg-amber-100 text-amber-700">
                        Sedang mengerjakan
                      </Badge>
                    )}
                    {s.hasPreviousAttempt && !s.examStarted && !s.examFinished && (
                      <Badge className="ml-auto text-xs bg-blue-100 text-blue-700">
                        Percobaan ke-{s.currentAttempt}
                      </Badge>
                    )}
                  </label>
                ))}
            </div>
          </div>

          <Button
            onClick={handleStartExam}
            disabled={!selectedStudentId || loginLoading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-6 text-base"
          >
            {loginLoading ? (
              <RefreshCw className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <ArrowRight className="w-5 h-5 mr-2" />
            )}
            {loginLoading ? 'Memulai...' : 'Mulai Ujian'}
          </Button>

          <div className="text-center">
            <button
              onClick={() => {
                setScreen('admin');
                fetchAdminResults();
              }}
              className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
            >
              Panel Admin
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  /* ================================================================ */
  /*  Render: Exam Screen                                              */
  /* ================================================================ */

  const renderExam = () => {
    const currentQ = examQuestions[currentIdx];
    if (!currentQ) return null;

    const answeredCount = examQuestions.filter((q) => q.answered).length;
    const progressPercent = (answeredCount / examQuestions.length) * 100;

    // Get the options in shuffled order
    const optionMap: Record<string, string> = {
      A: currentQ.question.optionA,
      B: currentQ.question.optionB,
      C: currentQ.question.optionC,
      D: currentQ.question.optionD,
      E: currentQ.question.optionE,
    };

    const isTimeWarning = timeRemaining < 300; // Less than 5 minutes

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col select-none">
        {/* Top Bar */}
        <div className="bg-white border-b shadow-sm sticky top-0 z-50">
          <div className="max-w-4xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-600" />
                <span className="font-semibold text-sm text-emerald-800 truncate max-w-[120px] sm:max-w-none">
                  {studentName}
                </span>
              </div>

              {/* Timer */}
              <div
                className={`flex items-center gap-2 px-4 py-2 rounded-full font-mono text-lg font-bold ${
                  isTimeWarning
                    ? 'bg-red-100 text-red-700 animate-pulse'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                <Clock className="w-5 h-5" />
                {formatTime(timeRemaining)}
              </div>

              <Button
                variant="destructive"
                size="sm"
                onClick={() => setConfirmSubmit(true)}
                className="text-xs"
              >
                <Flag className="w-4 h-4 mr-1" />
                Kumpulkan
              </Button>
            </div>

            {/* Progress bar */}
            <div className="mt-2 flex items-center gap-2">
              <Progress value={progressPercent} className="h-2 flex-1" />
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {answeredCount}/{examQuestions.length} dijawab
              </span>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-4 flex gap-4">
          {/* Question Navigation Sidebar (desktop) */}
          <div className="hidden lg:block w-56 shrink-0">
            <Card className="sticky top-24">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-semibold">Navigasi Soal</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="max-h-64 overflow-y-auto pr-1">
                  <div className="grid grid-cols-5 gap-1.5">
                    {examQuestions.map((q, i) => {
                      // Only lock unopened questions during 1-min timer; opened questions are always accessible
                      const isLocked = !canNavigate && !q.isOpened && i !== currentIdx;
                      return (
                        <button
                          key={q.id}
                          onClick={() => handleOpenQuestion(i)}
                          disabled={isLocked}
                          className={`w-9 h-9 rounded-md text-xs font-bold transition-all ${
                            isLocked
                              ? 'opacity-40 cursor-not-allowed bg-gray-200 text-gray-400'
                              : i === currentIdx
                              ? 'ring-2 ring-emerald-500 bg-emerald-100 text-emerald-700'
                              : q.answered
                              ? 'bg-emerald-500 text-white'
                              : q.isOpened
                              ? 'bg-amber-100 text-amber-700'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          {q.orderIndex}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Separator className="my-3" />
                <div className="space-y-1.5 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-emerald-500" />
                    <span>Terjawab</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-amber-100" />
                    <span>Sudah dibuka</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-gray-100" />
                    <span>Belum dibuka</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Question Content */}
          <div className="flex-1 min-w-0">
            <Card className="shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="text-sm font-bold">
                    Soal {currentQ.orderIndex} dari {examQuestions.length}
                  </Badge>
                  {!canNavigate && (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-700 text-xs">
                      <Lock className="w-3 h-3 mr-1" />
                      Tunggu {questionTimer} detik untuk buka soal baru
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Question text */}
                <div className="text-base leading-relaxed font-medium whitespace-pre-wrap">
                  {currentQ.question.soal}
                </div>

                {/* Options */}
                <RadioGroup
                  value={currentQ.studentAnswer || ''}
                  onValueChange={handleAnswer}
                  className="space-y-3"
                >
                  {currentQ.optionOrder.map((label) => {
                    const text = optionMap[label];
                    if (!text) return null; // Skip empty options
                    return (
                      <label
                        key={label}
                        className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          currentQ.studentAnswer === label
                            ? 'border-emerald-500 bg-emerald-50'
                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <RadioGroupItem value={label} className="mt-0.5" />
                        <span className="text-sm leading-relaxed">{text}</span>
                      </label>
                    );
                  })}
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between mt-4">
              <Button
                variant="outline"
                onClick={() => currentIdx > 0 && handleOpenQuestion(currentIdx - 1)}
                disabled={currentIdx === 0 || (!canNavigate && !examQuestions[currentIdx - 1]?.isOpened)}
                className="gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Sebelumnya
              </Button>

              {/* Mobile nav button */}
              <div className="lg:hidden">
                <MobileNav
                  examQuestions={examQuestions}
                  currentIdx={currentIdx}
                  onNavigate={handleOpenQuestion}
                  canNavigate={canNavigate}
                />
              </div>

              <Button
                onClick={() =>
                  currentIdx < examQuestions.length - 1 && handleOpenQuestion(currentIdx + 1)
                }
                disabled={currentIdx === examQuestions.length - 1 || (!canNavigate && !examQuestions[currentIdx + 1]?.isOpened)}
                className="bg-emerald-600 hover:bg-emerald-700 gap-1"
              >
                Berikutnya
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Tab Switch Warning Dialog */}
        <AlertDialog open={tabSwitchWarning} onOpenChange={setTabSwitchWarning}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="w-6 h-6" />
                PERINGATAN!
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base">
                Anda terdeteksi berpindah dari halaman ujian! Perpindahan tab telah dicatat oleh
                sistem. Jika Anda berpindah tab sebanyak <strong>{MAX_TAB_SWITCHES} kali</strong>,
                ujian akan dikumpulkan secara otomatis.
                <br /><br />
                <strong>Sisa kesempatan: {MAX_TAB_SWITCHES - tabSwitchCount} kali</strong>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogAction className="bg-red-600 hover:bg-red-700">
                Mengerti, Lanjutkan Ujian
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Confirm Submit Dialog */}
        <AlertDialog open={confirmSubmit} onOpenChange={setConfirmSubmit}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Kumpulkan Ujian?</AlertDialogTitle>
              <AlertDialogDescription className="text-base space-y-2">
                <span className="block">
                  Anda telah menjawab <strong>{answeredCount}</strong> dari{' '}
                  <strong>{examQuestions.length}</strong> soal.
                </span>
                {answeredCount < examQuestions.length && (
                  <span className="block text-amber-600 font-medium">
                    Masih ada {examQuestions.length - answeredCount} soal yang belum dijawab!
                  </span>
                )}
                <span className="block text-red-600 font-medium">
                  Tindakan ini tidak dapat dibatalkan!
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setConfirmSubmit(false)}>
                Kembali
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleSubmit}
                disabled={submitLoading}
                className="bg-red-600 hover:bg-red-700"
              >
                {submitLoading ? 'Mengumpulkan...' : 'Ya, Kumpulkan'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  };

  /* ================================================================ */
  /*  Render: Result Screen                                            */
  /* ================================================================ */

  const renderResult = () => {
    if (!result) return null;

    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md shadow-xl border-0">
          <CardHeader className="text-center">
            <div
              className={`w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center ${
                result.score >= 70 ? 'bg-emerald-100' : result.score >= 50 ? 'bg-amber-100' : 'bg-red-100'
              }`}
            >
              {result.score >= 70 ? (
                <CheckCircle2 className="w-12 h-12 text-emerald-600" />
              ) : result.score >= 50 ? (
                <AlertTriangle className="w-12 h-12 text-amber-600" />
              ) : (
                <AlertTriangle className="w-12 h-12 text-red-600" />
              )}
            </div>
            <CardTitle className="text-xl font-bold">Ujian Selesai</CardTitle>
            <p className="text-sm text-muted-foreground">{studentName}</p>
            {autoSubmitReason && (
              <p className="text-sm text-red-600 font-medium mt-2">{autoSubmitReason}</p>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 bg-white rounded-lg border">
                <p className="text-2xl font-bold text-emerald-600">{result.correctCount}</p>
                <p className="text-xs text-muted-foreground">Benar</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg border">
                <p className="text-2xl font-bold text-red-600">
                  {result.answeredCount - result.correctCount}
                </p>
                <p className="text-xs text-muted-foreground">Salah</p>
              </div>
              <div className="text-center p-3 bg-white rounded-lg border">
                <p className="text-2xl font-bold text-amber-600">
                  {result.totalQuestions - result.answeredCount}
                </p>
                <p className="text-xs text-muted-foreground">Tidak Dijawab</p>
              </div>
            </div>

            <div className="text-center p-4 bg-white rounded-lg border">
              <p className="text-sm text-muted-foreground mb-1">Nilai Akhir</p>
              <p
                className={`text-5xl font-bold ${
                  result.score >= 70
                    ? 'text-emerald-600'
                    : result.score >= 50
                    ? 'text-amber-600'
                    : 'text-red-600'
                }`}
              >
                {result.score}
              </p>
            </div>

            <Button
              onClick={() => {
                setScreen('login');
                fetchStudents();
                setAutoSubmitReason('');
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              <Home className="w-4 h-4 mr-2" />
              Kembali ke Halaman Utama
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  };

  /* ================================================================ */
  /*  Render: Admin Screen                                             */
  /* ================================================================ */

  const renderAdmin = () => {
    if (!adminAuthed) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm shadow-lg">
            <CardHeader className="text-center">
              <Lock className="w-12 h-12 mx-auto text-slate-400 mb-2" />
              <CardTitle>Panel Admin</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <input
                type="password"
                placeholder="Masukkan password admin"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
                className="w-full px-4 py-2 border rounded-lg text-sm"
              />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setScreen('login')} className="flex-1">
                  Kembali
                </Button>
                <Button onClick={handleAdminLogin} className="flex-1 bg-slate-800 hover:bg-slate-900">
                  Masuk
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <div className="bg-slate-800 text-white px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              <h1 className="font-bold">Panel Admin — Ujian Agama Katolik</h1>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setAdminAuthed(false);
                setAdminPassword('');
                setScreen('login');
              }}
              className="text-white hover:bg-slate-700"
            >
              <LogOut className="w-4 h-4 mr-1" />
              Keluar
            </Button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto p-4">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            <Card>
              <CardContent className="p-4 text-center">
                <Users className="w-6 h-6 mx-auto text-slate-400 mb-1" />
                <p className="text-2xl font-bold">{adminResults.length}</p>
                <p className="text-xs text-muted-foreground">Total Siswa</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400 mb-1" />
                <p className="text-2xl font-bold">
                  {adminResults.filter((r) => r.examFinished).length}
                </p>
                <p className="text-xs text-muted-foreground">Selesai</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <Clock className="w-6 h-6 mx-auto text-amber-400 mb-1" />
                <p className="text-2xl font-bold">
                  {adminResults.filter((r) => r.examStarted && !r.examFinished).length}
                </p>
                <p className="text-xs text-muted-foreground">Sedang Mengerjakan</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <AlertTriangle className="w-6 h-6 mx-auto text-red-400 mb-1" />
                <p className="text-2xl font-bold">
                  {adminResults.filter((r) => r.tabSwitches > 0).length}
                </p>
                <p className="text-xs text-muted-foreground">Pindah Tab</p>
              </CardContent>
            </Card>
          </div>

          {/* Student Results Table */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Hasil Ujian Siswa</CardTitle>
              <Button variant="outline" size="sm" onClick={fetchAdminResults}>
                <RefreshCw className={`w-4 h-4 mr-1 ${adminLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-slate-50">
                      <th className="text-left p-3 font-semibold">No</th>
                      <th className="text-left p-3 font-semibold">Nama</th>
                      <th className="text-center p-3 font-semibold">Status</th>
                      <th className="text-center p-3 font-semibold">Percobaan</th>
                      <th className="text-center p-3 font-semibold">Dijawab</th>
                      <th className="text-center p-3 font-semibold">Benar</th>
                      <th className="text-center p-3 font-semibold">Nilai</th>
                      <th className="text-center p-3 font-semibold">Pindah Tab</th>
                      <th className="text-center p-3 font-semibold">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adminResults.map((r, idx) => (
                      <tr key={r.id} className="border-b hover:bg-slate-50">
                        <td className="p-3">{idx + 1}</td>
                        <td className="p-3 font-medium">{r.name}</td>
                        <td className="p-3 text-center">
                          {r.examFinished ? (
                            <Badge className="bg-emerald-100 text-emerald-700">Selesai</Badge>
                          ) : r.examStarted ? (
                            <Badge className="bg-amber-100 text-amber-700">Mengerjakan</Badge>
                          ) : r.totalAttempts > 0 ? (
                            <Badge className="bg-blue-100 text-blue-700">Dibuka Ulang</Badge>
                          ) : (
                            <Badge variant="secondary">Belum Mulai</Badge>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {r.totalAttempts > 1 ? (
                            <span className="font-semibold text-blue-600">{r.currentAttempt}/{r.totalAttempts}</span>
                          ) : (
                            <span className="text-gray-400">1</span>
                          )}
                        </td>
                        <td className="p-3 text-center">{r.answeredCount}/{r.totalQuestions}</td>
                        <td className="p-3 text-center">{r.correctCount}</td>
                        <td className="p-3 text-center">
                          <span
                            className={`font-bold ${
                              r.score >= 70
                                ? 'text-emerald-600'
                                : r.score >= 50
                                ? 'text-amber-600'
                                : r.examFinished
                                ? 'text-red-600'
                                : 'text-gray-400'
                            }`}
                          >
                            {r.examFinished ? r.score : '-'}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          {r.tabSwitches > 0 ? (
                            <Badge variant="destructive">{r.tabSwitches}</Badge>
                          ) : (
                            <span className="text-gray-400">0</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex gap-1 justify-center flex-wrap">
                            {(r.examFinished || r.totalAttempts > 0) && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedAdminStudent(r)}
                                className="text-xs"
                              >
                                <Eye className="w-3 h-3 mr-1" />
                                Detail
                              </Button>
                            )}
                            {r.examFinished && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleReopenExam(r.id, r.name)}
                                className="text-xs text-blue-600 hover:text-blue-700 border-blue-300 hover:border-blue-400"
                              >
                                <ArrowRight className="w-3 h-3 mr-1" />
                                Buka Ulang
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleResetExam(r.id)}
                              className="text-xs text-red-600 hover:text-red-700"
                            >
                              <RefreshCw className="w-3 h-3 mr-1" />
                              Reset
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Admin Detail Dialog */}
        <Dialog
          open={!!selectedAdminStudent}
          onOpenChange={() => setSelectedAdminStudent(null)}
        >
          <DialogContent className="max-w-3xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Detail Jawaban: {selectedAdminStudent?.name}</DialogTitle>
              <DialogDescription>
                Percobaan ke-{selectedAdminStudent?.currentAttempt} dari {selectedAdminStudent?.totalAttempts} — Nilai: {selectedAdminStudent?.score} — {selectedAdminStudent?.correctCount} benar dari{' '}
                {selectedAdminStudent?.totalQuestions} soal
              </DialogDescription>
            </DialogHeader>

            {/* Attempt selector if multiple attempts */}
            {selectedAdminStudent && selectedAdminStudent.attemptHistory.length > 1 && (
              <AttemptSelector
                attemptHistory={selectedAdminStudent.attemptHistory}
                currentAttempt={selectedAdminStudent.currentAttempt}
                onSelectAttempt={(attemptNum) => {
                  if (!selectedAdminStudent) return;
                  const attemptData = selectedAdminStudent.attemptHistory.find(a => a.attempt === attemptNum);
                  if (attemptData) {
                    setSelectedAdminStudent({
                      ...selectedAdminStudent,
                      answers: attemptData.answers,
                      totalQuestions: attemptData.totalQuestions,
                      answeredCount: attemptData.answeredCount,
                      correctCount: attemptData.correctCount,
                      score: attemptData.score,
                      currentAttempt: attemptNum,
                    });
                  }
                }}
              />
            )}

            <ScrollArea className="max-h-[50vh]">
              <div className="space-y-3 pr-4">
                {selectedAdminStudent?.answers.map((a, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border-2 ${
                      a.isCorrect
                        ? 'border-emerald-200 bg-emerald-50'
                        : a.originalAnswer
                        ? 'border-red-200 bg-red-50'
                        : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="font-bold text-sm min-w-[28px]">{a.orderIndex}.</span>
                      <div className="flex-1">
                        <p className="text-sm font-medium mb-1">{a.soal}</p>
                        <div className="text-xs space-y-0.5">
                          <p>
                            Jawaban siswa:{' '}
                            <strong>
                              {a.originalAnswer
                                ? a[`option${a.originalAnswer}` as keyof typeof a] || ''
                                : 'Tidak dijawab'}
                            </strong>
                          </p>
                          <p>
                            Kunci jawaban:{' '}
                            <strong className="text-emerald-700">
                              {a[`option${a.kunci}` as keyof typeof a] || ''}
                            </strong>
                          </p>
                          {a.pembahasan && (
                            <p className="text-muted-foreground mt-1 italic">{a.pembahasan}</p>
                          )}
                        </div>
                      </div>
                      {a.isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  /* ================================================================ */
  /*  Main Render                                                      */
  /* ================================================================ */

  return (
    <>
      {screen === 'login' && renderLogin()}
      {screen === 'exam' && renderExam()}
      {screen === 'result' && renderResult()}
      {screen === 'admin' && renderAdmin()}
    </>
  );
}

/* ================================================================== */
/*  Mobile Navigation Component                                        */
/* ================================================================== */

function MobileNav({
  examQuestions,
  currentIdx,
  onNavigate,
  canNavigate,
}: {
  examQuestions: ExamQuestionData[];
  currentIdx: number;
  onNavigate: (idx: number) => void;
  canNavigate: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} className="gap-1 text-xs">
        <Eye className="w-4 h-4" />
        Soal ({examQuestions.filter((q) => q.answered).length}/{examQuestions.length})
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Daftar Soal</DialogTitle>
            {!canNavigate && (
              <DialogDescription className="text-amber-600">
                Soal yang belum dibuka terkunci selama 1 menit. Soal yang sudah dibuka tetap bisa diakses.
              </DialogDescription>
            )}
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto pr-1">
            <div className="grid grid-cols-5 gap-2">
              {examQuestions.map((q, i) => {
                // Only lock unopened questions during 1-min timer; opened questions are always accessible
                const isLocked = !canNavigate && !q.isOpened && i !== currentIdx;
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      if (isLocked) return;
                      onNavigate(i);
                      setOpen(false);
                    }}
                    disabled={isLocked}
                    className={`w-10 h-10 rounded-md text-sm font-bold transition-all ${
                      isLocked
                        ? 'opacity-40 cursor-not-allowed bg-gray-200 text-gray-400'
                        : i === currentIdx
                        ? 'ring-2 ring-emerald-500 bg-emerald-100 text-emerald-700'
                        : q.answered
                        ? 'bg-emerald-500 text-white'
                        : q.isOpened
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {q.orderIndex}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="space-y-1.5 text-xs mt-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-emerald-500" />
              <span>Terjawab</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-amber-100 border" />
              <span>Sudah dibuka (selalu bisa diakses)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-gray-100 border" />
              <span>Belum dibuka (terkunci 1 menit)</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/* ================================================================== */
/*  Attempt Selector Component                                         */
/* ================================================================== */

function AttemptSelector({
  attemptHistory,
  currentAttempt,
  onSelectAttempt,
}: {
  attemptHistory: AttemptData[];
  currentAttempt: number;
  onSelectAttempt: (attempt: number) => void;
}) {
  return (
    <div className="flex gap-2 flex-wrap py-2">
      <span className="text-sm font-medium text-muted-foreground self-center mr-1">Lihat percobaan:</span>
      {attemptHistory.map((a) => (
        <button
          key={a.attempt}
          onClick={() => onSelectAttempt(a.attempt)}
          className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
            a.attempt === currentAttempt
              ? 'bg-blue-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          ke-{a.attempt} ({a.score})
        </button>
      ))}
    </div>
  );
}
