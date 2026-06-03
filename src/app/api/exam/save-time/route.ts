import { updateStudent } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId, timeRemaining } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    await updateStudent(studentId, { timeRemaining });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to save time:', error);
    return NextResponse.json({ error: 'Gagal menyimpan waktu' }, { status: 500 });
  }
}
