import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const students = await db.student.findMany({
      orderBy: { name: 'asc' },
      include: {
        examQuestions: {
          include: { question: true },
          orderBy: [{ attempt: 'asc' }, { orderIndex: 'asc' }],
        },
      },
    });

    const results = students.map((student) => {
      const totalQuestions = student.examQuestions.length;
      const currentAttempt = student.currentAttempt;

      // Group exam questions by attempt
      const attemptsMap = new Map<number, typeof student.examQuestions>();
      for (const eq of student.examQuestions) {
        if (!attemptsMap.has(eq.attempt)) {
          attemptsMap.set(eq.attempt, []);
        }
        attemptsMap.get(eq.attempt)!.push(eq);
      }

      // Calculate stats for current attempt
      const currentAttemptQuestions = attemptsMap.get(currentAttempt) || [];
      let correctCount = 0;
      let answeredCount = 0;

      for (const eq of currentAttemptQuestions) {
        if (eq.studentAnswer) {
          answeredCount++;
          if (eq.studentAnswer === eq.question.kunci) {
            correctCount++;
          }
        }
      }

      // Build attempt history
      const attemptHistory = Array.from(attemptsMap.entries())
        .sort(([a], [b]) => a - b)
        .map(([attemptNum, questions]) => {
          let aCorrect = 0;
          let aAnswered = 0;
          for (const eq of questions) {
            if (eq.studentAnswer) {
              aAnswered++;
              if (eq.studentAnswer === eq.question.kunci) {
                aCorrect++;
              }
            }
          }
          return {
            attempt: attemptNum,
            totalQuestions: questions.length,
            answeredCount: aAnswered,
            correctCount: aCorrect,
            score: questions.length > 0 ? Math.round((aCorrect / questions.length) * 100) : 0,
            answers: questions.map((eq) => {
              const isCorrect = eq.studentAnswer ? eq.studentAnswer === eq.question.kunci : false;
              return {
                orderIndex: eq.orderIndex,
                soal: eq.question.soal,
                studentAnswer: eq.studentAnswer,
                originalAnswer: eq.studentAnswer,
                kunci: eq.question.kunci,
                isCorrect,
                optionA: eq.question.optionA,
                optionB: eq.question.optionB,
                optionC: eq.question.optionC,
                optionD: eq.question.optionD,
                optionE: eq.question.optionE,
                pembahasan: eq.question.pembahasan,
              };
            }),
          };
        });

      return {
        id: student.id,
        name: student.name,
        examStarted: student.examStarted,
        examFinished: student.examFinished,
        startedAt: student.startedAt,
        finishedAt: student.finishedAt,
        timeRemaining: student.timeRemaining,
        tabSwitches: student.tabSwitches,
        currentAttempt,
        totalAttempts: attemptsMap.size,
        totalQuestions: currentAttemptQuestions.length,
        answeredCount,
        correctCount,
        score: currentAttemptQuestions.length > 0 ? Math.round((correctCount / currentAttemptQuestions.length) * 100) : 0,
        answers: currentAttemptQuestions.map((eq) => {
          const isCorrect = eq.studentAnswer ? eq.studentAnswer === eq.question.kunci : false;
          return {
            orderIndex: eq.orderIndex,
            soal: eq.question.soal,
            studentAnswer: eq.studentAnswer,
            originalAnswer: eq.studentAnswer,
            kunci: eq.question.kunci,
            isCorrect,
            optionA: eq.question.optionA,
            optionB: eq.question.optionB,
            optionC: eq.question.optionC,
            optionD: eq.question.optionD,
            optionE: eq.question.optionE,
            pembahasan: eq.question.pembahasan,
          };
        }),
        attemptHistory,
      };
    });

    return NextResponse.json(results);
  } catch (error) {
    console.error('Failed to fetch results:', error);
    return NextResponse.json({ error: 'Failed to fetch results' }, { status: 500 });
  }
}
