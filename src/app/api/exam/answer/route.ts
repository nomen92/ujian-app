import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId, examQuestionId, answer } = await request.json();

    if (!studentId || !examQuestionId || !answer) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    const eq = await db.examQuestion.findFirst({
      where: { id: examQuestionId, studentId },
    });

    if (!eq) {
      return NextResponse.json({ error: 'Soal tidak ditemukan' }, { status: 404 });
    }

    await db.examQuestion.update({
      where: { id: examQuestionId },
      data: {
        studentAnswer: answer,
        answered: true,
        isOpened: true,
        openedAt: eq.openedAt || new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to save answer:', error);
    return NextResponse.json({ error: 'Gagal menyimpan jawaban' }, { status: 500 });
  }
}
