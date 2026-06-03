import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    const student = await db.student.findUnique({ where: { id: studentId } });
    if (!student) {
      return NextResponse.json({ error: 'Siswa tidak ditemukan' }, { status: 404 });
    }

    if (!student.examFinished) {
      return NextResponse.json({ error: 'Siswa belum menyelesaikan ujian', attempt: student.currentAttempt }, { status: 400 });
    }

    // Increment attempt counter and reset exam state
    const newAttempt = student.currentAttempt + 1;

    await db.student.update({
      where: { id: studentId },
      data: {
        currentAttempt: newAttempt,
        examStarted: false,
        examFinished: false,
        startedAt: null,
        finishedAt: null,
        timeRemaining: null,
        tabSwitches: 0,
      },
    });

    return NextResponse.json({
      success: true,
      newAttempt,
      message: `Ujian dibuka ulang untuk percobaan ke-${newAttempt}. Data percobaan sebelumnya tetap tersimpan.`,
    });
  } catch (error) {
    console.error('Failed to reopen exam:', error);
    return NextResponse.json({ error: 'Gagal membuka ulang ujian' }, { status: 500 });
  }
}
