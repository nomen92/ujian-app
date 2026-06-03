import { getStudents } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const students = await getStudents();

    const result = students.map((s: any) => {
      const totalAttempts = s.currentAttempt || 0;
      const hasPreviousAttempt = s.currentAttempt > 1;
      return {
        id: s.id,
        name: s.name,
        examStarted: s.examStarted,
        examFinished: s.examFinished,
        startedAt: s.startedAt,
        finishedAt: s.finishedAt,
        tabSwitches: s.tabSwitches,
        currentAttempt: s.currentAttempt,
        totalAttempts,
        hasPreviousAttempt,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to fetch students:', error);
    return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 });
  }
}
