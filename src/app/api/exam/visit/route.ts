import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId, examQuestionId } = await request.json();

    if (!studentId || !examQuestionId) {
      return NextResponse.json({ error: 'Data tidak lengkap' }, { status: 400 });
    }

    const eq = await db.examQuestion.findFirst({
      where: { id: examQuestionId, studentId },
    });

    if (!eq) {
      return NextResponse.json({ error: 'Soal tidak ditemukan' }, { status: 404 });
    }

    // Only mark as opened if not already opened
    if (!eq.isOpened) {
      await db.examQuestion.update({
        where: { id: examQuestionId },
        data: {
          isOpened: true,
          openedAt: new Date(),
        },
      });
    }

    return NextResponse.json({ success: true, isOpened: eq.isOpened });
  } catch (error) {
    console.error('Failed to visit question:', error);
    return NextResponse.json({ error: 'Gagal mencatat kunjungan soal' }, { status: 500 });
  }
}
