import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    await db.student.update({
      where: { id: studentId },
      data: { tabSwitches: { increment: 1 } },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to log tab switch:', error);
    return NextResponse.json({ error: 'Gagal mencatat perpindahan tab' }, { status: 500 });
  }
}
