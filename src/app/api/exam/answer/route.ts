import { getExamQuestionById, updateExamQuestion } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId, examQuestionId, answer } = await request.json();

    if (!studentId || !examQuestionId || !answer) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    const eq = await getExamQuestionById(examQuestionId, studentId);

    if (!eq) {
      return NextResponse.json({ error: 'Soal tidak ditemukan' }, { status: 404 });
    }

    await updateExamQuestion(examQuestionId, {
      studentAnswer: answer,
      answered: true,
      isOpened: true,
      openedAt: eq.openedAt ? new Date(eq.openedAt) : new Date(),
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to save answer:', error);
    return NextResponse.json({ error: 'Gagal menyimpan jawaban' }, { status: 500 });
  }
}
