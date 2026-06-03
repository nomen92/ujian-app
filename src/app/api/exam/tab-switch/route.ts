import { incrementTabSwitches } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { studentId } = await request.json();

    if (!studentId) {
      return NextResponse.json({ error: 'Student ID diperlukan' }, { status: 400 });
    }

    await incrementTabSwitches(studentId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to log tab switch:', error);
    return NextResponse.json({ error: 'Gagal mencatat perpindahan tab' }, { status: 500 });
  }
}
