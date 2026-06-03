import { getStudentById, getAllQuestions, getExamQuestions, createExamQuestion, updateStudent, getExamConfig } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    const student = await getStudentById(studentId);
    if (!student) {
      return NextResponse.json({ error: 'Siswa tidak ditemukan' }, { status: 404 });
    }

    if (student.examFinished) {
      return NextResponse.json({ error: 'Ujian sudah diselesaikan' }, { status: 400 });
    }

    const attempt = student.currentAttempt;

    // If exam already started (current attempt), return existing data for this attempt
    if (student.examStarted) {
      const examQuestions = await getExamQuestions(studentId, attempt);
      const config = await getExamConfig();

      // Calculate remaining time
      const now = new Date();
      const elapsedSeconds = student.startedAt
        ? Math.floor((now.getTime() - new Date(student.startedAt).getTime()) / 1000)
        : 0;
      const totalSeconds = (config?.durationMinutes || 90) * 60;
      const timeRemaining = Math.max(0, (student.timeRemaining || totalSeconds) - elapsedSeconds);

      return NextResponse.json({
        student: { id: student.id, name: student.name },
        examQuestions: examQuestions.map((eq) => ({
          id: eq.id,
          orderIndex: eq.orderIndex,
          optionOrder: JSON.parse(eq.optionOrder),
          isOpened: eq.isOpened,
          answered: eq.answered,
          studentAnswer: eq.studentAnswer,
          openedAt: eq.openedAt,
          question: {
            id: eq.question.id,
            no: eq.question.no,
            soal: eq.question.soal,
            optionA: eq.question.optionA,
            optionB: eq.question.optionB,
            optionC: eq.question.optionC,
            optionD: eq.question.optionD,
            optionE: eq.question.optionE,
          },
        })),
        timeRemaining,
        attempt,
        config: {
          totalQuestions: config?.totalQuestions || 50,
          durationMinutes: config?.durationMinutes || 90,
          minViewSeconds: config?.minViewSeconds || 60,
        },
        resumed: true,
      });
    }

    // Get config
    const config = await getExamConfig();
    const totalQuestions = config?.totalQuestions || 50;

    // Randomly select 50 questions from 80
    const allQuestions = await getAllQuestions();
    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
    const selected = shuffled.slice(0, totalQuestions);

    // Create exam questions with shuffled options for this attempt
    const examQuestions = [];
    for (let i = 0; i < selected.length; i++) {
      const q = selected[i];
      // Shuffle option labels
      const optionLabels = ['A', 'B', 'C', 'D', 'E'];
      const shuffledLabels = [...optionLabels].sort(() => Math.random() - 0.5);
      const optionOrder = JSON.stringify(shuffledLabels);

      const eqId = crypto.randomUUID();

      await createExamQuestion({
        id: eqId,
        studentId,
        questionId: q.id,
        orderIndex: i + 1,
        attempt,
        optionOrder,
        isOpened: false,
        answered: false,
      });

      examQuestions.push({
        id: eqId,
        orderIndex: i + 1,
        optionOrder: shuffledLabels,
        isOpened: false,
        answered: false,
        studentAnswer: null,
        question: {
          id: q.id,
          no: q.no,
          soal: q.soal,
          optionA: q.optionA,
          optionB: q.optionB,
          optionC: q.optionC,
          optionD: q.optionD,
          optionE: q.optionE,
        },
      });
    }

    // Update student - mark exam as started
    const now = new Date();
    const totalSeconds = (config?.durationMinutes || 90) * 60;
    await updateStudent(studentId, {
      examStarted: true,
      startedAt: now,
      timeRemaining: totalSeconds,
      tabSwitches: 0,
    });

    return NextResponse.json({
      student: { id: student.id, name: student.name },
      examQuestions,
      timeRemaining: totalSeconds,
      attempt,
      config: {
        totalQuestions: config?.totalQuestions || 50,
        durationMinutes: config?.durationMinutes || 90,
        minViewSeconds: config?.minViewSeconds || 60,
      },
      resumed: false,
    });
  } catch (error) {
    console.error('Failed to start exam:', error);
    return NextResponse.json({ error: 'Gagal memulai ujian' }, { status: 500 });
  }
}
