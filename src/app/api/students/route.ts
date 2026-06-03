import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const students = await db.student.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        examStarted: true,
        examFinished: true,
        startedAt: true,
        finishedAt: true,
        tabSwitches: true,
        currentAttempt: true,
        _count: {
          select: { examQuestions: true },
        },
      },
    });

    const result = students.map((s) => ({
      id: s.id,
      name: s.name,
      examStarted: s.examStarted,
      examFinished: s.examFinished,
      startedAt: s.startedAt,
      finishedAt: s.finishedAt,
      tabSwitches: s.tabSwitches,
      currentAttempt: s.currentAttempt,
      totalAttempts: s._count.examQuestions > 0 ? s.currentAttempt : 0,
      hasPreviousAttempt: s.currentAttempt > 1 || (s._count.examQuestions > 0 && s.examFinished === false && s.examStarted === false),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Failed to fetch students:', error);
    return NextResponse.json({ error: 'Failed to fetch students' }, { status: 500 });
  }
}
