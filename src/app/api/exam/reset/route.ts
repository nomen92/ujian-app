import { deleteExamQuestions, getStudentById, updateStudent } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    // Delete all exam questions for this student
    await deleteExamQuestions(studentId);

    // Reset student state
    await updateStudent(studentId, {
      examStarted: false,
      examFinished: false,
      startedAt: null,
      finishedAt: null,
      timeRemaining: null,
      tabSwitches: 0,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to reset exam:', error);
    return NextResponse.json({ error: 'Gagal mereset ujian' }, { status: 500 });
  }
}
