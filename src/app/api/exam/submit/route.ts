import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId, timeRemaining } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    const student = await db.student.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: 'Siswa tidak ditemukan' }, { status: 404 });
    }

    if (student.examFinished) {
      return NextResponse.json({ error: 'Ujian sudah diselesaikan' }, { status: 400 });
    }

    // Calculate score — only for the current attempt
    const examQuestions = await db.examQuestion.findMany({
      where: { studentId, attempt: student.currentAttempt },
      include: { question: true },
    });

    let correctCount = 0;
    let answeredCount = 0;

    for (const eq of examQuestions) {
      if (eq.studentAnswer) {
        answeredCount++;
        // studentAnswer is the original label (A/B/C/D/E) of the option the student selected.
        // The optionOrder shuffled the display order, but the label directly maps to
        // the original question's option (e.g., "C" always means optionC).
        // The kunci field also stores the original label, so we compare directly.
        if (eq.studentAnswer === eq.question.kunci) {
          correctCount++;
        }
      }
    }

    // Update student
    await db.student.update({
      where: { id: studentId },
      data: {
        examFinished: true,
        finishedAt: new Date(),
        timeRemaining: timeRemaining || 0,
      },
    });

    return NextResponse.json({
      success: true,
      result: {
        totalQuestions: examQuestions.length,
        answeredCount,
        correctCount,
        score: Math.round((correctCount / examQuestions.length) * 100),
      },
    });
  } catch (error) {
    console.error('Failed to submit exam:', error);
    return NextResponse.json({ error: 'Gagal mengumpulkan ujian' }, { status: 500 });
  }
}
