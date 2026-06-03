import { createClient, type Client } from '@libsql/client'

const globalForDb = globalThis as unknown as {
  tursoClient: Client | undefined
}

function createDbClient(): Client {
  const tursoUrl = process.env.TURSO_DATABASE_URL || ''
  const tursoToken = process.env.TURSO_AUTH_TOKEN || ''
  const isVercel = !!process.env.VERCEL

  if (tursoUrl.startsWith('libsql://') || tursoUrl.startsWith('http')) {
    return createClient({ url: tursoUrl, authToken: tursoToken || undefined })
  }

  if (isVercel) {
    throw new Error('TURSO_DATABASE_URL is required on Vercel.')
  }

  const localPath = process.env.DATABASE_URL
    ? process.env.DATABASE_URL.replace('file:', '')
    : './db/custom.db'

  return createClient({ url: `file:${localPath}` })
}

export const turso: Client = globalForDb.tursoClient ?? createDbClient()
if (process.env.NODE_ENV !== 'production') globalForDb.tursoClient = turso

function toBool(val: any): boolean { return val === 1 || val === true }
function toInt(val: boolean | null | undefined): number | null {
  if (val === null || val === undefined) return null
  return val ? 1 : 0
}

export async function getStudents() {
  const result = await turso.execute('SELECT * FROM "Student" ORDER BY name ASC')
  return result.rows.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    examStarted: toBool(row.examStarted),
    examFinished: toBool(row.examFinished),
    startedAt: row.startedAt as string | null,
    finishedAt: row.finishedAt as string | null,
    timeRemaining: row.timeRemaining as number | null,
    tabSwitches: row.tabSwitches as number,
    currentAttempt: row.currentAttempt as number,
  }))
}

export async function getStudentById(id: string) {
  const result = await turso.execute({ sql: 'SELECT * FROM "Student" WHERE id = ?', args: [id] })
  if (result.rows.length === 0) return null
  const row = result.rows[0]
  return {
    id: row.id as string,
    name: row.name as string,
    examStarted: toBool(row.examStarted),
    examFinished: toBool(row.examFinished),
    startedAt: row.startedAt as string | null,
    finishedAt: row.finishedAt as string | null,
    timeRemaining: row.timeRemaining as number | null,
    tabSwitches: row.tabSwitches as number,
    currentAttempt: row.currentAttempt as number,
  }
}

export async function updateStudent(id: string, data: Record<string, any>) {
  const sets: string[] = []
  const args: any[] = []
  if (data.examStarted !== undefined) { sets.push('"examStarted" = ?'); args.push(toInt(data.examStarted)) }
  if (data.examFinished !== undefined) { sets.push('"examFinished" = ?'); args.push(toInt(data.examFinished)) }
  if (data.startedAt !== undefined) { sets.push('"startedAt" = ?'); args.push(data.startedAt ? (data.startedAt instanceof Date ? data.startedAt.toISOString() : data.startedAt) : null) }
  if (data.finishedAt !== undefined) { sets.push('"finishedAt" = ?'); args.push(data.finishedAt ? (data.finishedAt instanceof Date ? data.finishedAt.toISOString() : data.finishedAt) : null) }
  if (data.timeRemaining !== undefined) { sets.push('"timeRemaining" = ?'); args.push(data.timeRemaining) }
  if (data.tabSwitches !== undefined) { sets.push('"tabSwitches" = ?'); args.push(data.tabSwitches) }
  if (data.currentAttempt !== undefined) { sets.push('"currentAttempt" = ?'); args.push(data.currentAttempt) }
  if (sets.length === 0) return
  args.push(id)
  await turso.execute({ sql: `UPDATE "Student" SET ${sets.join(', ')} WHERE id = ?`, args })
}

export async function incrementTabSwitches(studentId: string) {
  await turso.execute({ sql: 'UPDATE "Student" SET "tabSwitches" = "tabSwitches" + 1 WHERE id = ?', args: [studentId] })
}

export async function getAllQuestions() {
  const result = await turso.execute('SELECT * FROM "Question" ORDER BY no ASC')
  return result.rows.map((row) => ({
    id: row.id as string,
    no: row.no as number,
    topik: row.topik as string,
    level: row.level as string,
    soal: row.soal as string,
    optionA: row.optionA as string,
    optionB: row.optionB as string,
    optionC: row.optionC as string,
    optionD: row.optionD as string,
    optionE: row.optionE as string,
    kunci: row.kunci as string,
    pembahasan: row.pembahasan as string | null,
  }))
}

export async function getExamQuestions(studentId: string, attempt: number) {
  const result = await turso.execute({
    sql: `SELECT eq.*, q."no", q.soal, q."optionA", q."optionB", q."optionC", q."optionD", q."optionE", q.kunci, q.pembahasan
          FROM "ExamQuestion" eq JOIN "Question" q ON eq."questionId" = q.id
          WHERE eq."studentId" = ? AND eq.attempt = ? ORDER BY eq."orderIndex" ASC`,
    args: [studentId, attempt],
  })
  return result.rows.map((row) => ({
    id: row.id as string,
    studentId: row.studentId as string,
    questionId: row.questionId as string,
    orderIndex: row.orderIndex as number,
    attempt: row.attempt as number,
    optionOrder: row.optionOrder as string,
    studentAnswer: row.studentAnswer as string | null,
    openedAt: row.openedAt as string | null,
    isOpened: toBool(row.isOpened),
    answered: toBool(row.answered),
    question: {
      id: row.questionId as string,
      no: row.no as number,
      soal: row.soal as string,
      optionA: row.optionA as string,
      optionB: row.optionB as string,
      optionC: row.optionC as string,
      optionD: row.optionD as string,
      optionE: row.optionE as string,
      kunci: row.kunci as string,
      pembahasan: row.pembahasan as string | null,
    },
  }))
}

export async function createExamQuestion(data: {
  id: string; studentId: string; questionId: string; orderIndex: number;
  attempt: number; optionOrder: string; isOpened: boolean; answered: boolean;
}) {
  await turso.execute({
    sql: `INSERT INTO "ExamQuestion" ("id","studentId","questionId","orderIndex","attempt","optionOrder","isOpened","answered") VALUES (?,?,?,?,?,?,?,?)`,
    args: [data.id, data.studentId, data.questionId, data.orderIndex, data.attempt, data.optionOrder, toInt(data.isOpened), toInt(data.answered)],
  })
}

export async function getExamQuestionById(id: string, studentId: string) {
  const result = await turso.execute({ sql: 'SELECT * FROM "ExamQuestion" WHERE id = ? AND "studentId" = ?', args: [id, studentId] })
  if (result.rows.length === 0) return null
  const row = result.rows[0]
  return {
    id: row.id as string, studentId: row.studentId as string, questionId: row.questionId as string,
    orderIndex: row.orderIndex as number, attempt: row.attempt as number, optionOrder: row.optionOrder as string,
    studentAnswer: row.studentAnswer as string | null, openedAt: row.openedAt as string | null,
    isOpened: toBool(row.isOpened), answered: toBool(row.answered),
  }
}

export async function updateExamQuestion(id: string, data: Record<string, any>) {
  const sets: string[] = []
  const args: any[] = []
  if (data.studentAnswer !== undefined) { sets.push('"studentAnswer" = ?'); args.push(data.studentAnswer) }
  if (data.answered !== undefined) { sets.push('"answered" = ?'); args.push(toInt(data.answered)) }
  if (data.isOpened !== undefined) { sets.push('"isOpened" = ?'); args.push(toInt(data.isOpened)) }
  if (data.openedAt !== undefined) { sets.push('"openedAt" = ?'); args.push(data.openedAt ? (data.openedAt instanceof Date ? data.openedAt.toISOString() : data.openedAt) : null) }
  if (sets.length === 0) return
  args.push(id)
  await turso.execute({ sql: `UPDATE "ExamQuestion" SET ${sets.join(', ')} WHERE id = ?`, args })
}

export async function deleteExamQuestions(studentId: string) {
  await turso.execute({ sql: 'DELETE FROM "ExamQuestion" WHERE "studentId" = ?', args: [studentId] })
}

export async function getAllExamQuestions(studentId: string) {
  const result = await turso.execute({
    sql: `SELECT eq.*, q."no", q.soal, q."optionA", q."optionB", q."optionC", q."optionD", q."optionE", q.kunci, q.pembahasan
          FROM "ExamQuestion" eq JOIN "Question" q ON eq."questionId" = q.id
          WHERE eq."studentId" = ? ORDER BY eq.attempt ASC, eq."orderIndex" ASC`,
    args: [studentId],
  })
  return result.rows.map((row) => ({
    id: row.id as string, studentId: row.studentId as string, questionId: row.questionId as string,
    orderIndex: row.orderIndex as number, attempt: row.attempt as number, optionOrder: row.optionOrder as string,
    studentAnswer: row.studentAnswer as string | null, openedAt: row.openedAt as string | null,
    isOpened: toBool(row.isOpened), answered: toBool(row.answered),
    question: {
      id: row.questionId as string, no: row.no as number, soal: row.soal as string,
      optionA: row.optionA as string, optionB: row.optionB as string, optionC: row.optionC as string,
      optionD: row.optionD as string, optionE: row.optionE as string, kunci: row.kunci as string,
      pembahasan: row.pembahasan as string | null,
    },
  }))
}

export async function getExamConfig() {
  const result = await turso.execute('SELECT * FROM "ExamConfig" LIMIT 1')
  if (result.rows.length === 0) return { totalQuestions: 50, durationMinutes: 90, minViewSeconds: 60 }
  const row = result.rows[0]
  return {
    id: row.id as string, totalQuestions: row.totalQuestions as number,
    durationMinutes: row.durationMinutes as number, minViewSeconds: row.minViewSeconds as number,
    isActive: toBool(row.isActive),
  }
}

export async function getAdminResults() {
  const students = await getStudents()
  const results = []
  for (const student of students) {
    const allEq = await getAllExamQuestions(student.id)
    const attemptsMap = new Map<number, typeof allEq>()
    for (const eq of allEq) {
      if (!attemptsMap.has(eq.attempt)) attemptsMap.set(eq.attempt, [])
      attemptsMap.get(eq.attempt)!.push(eq)
    }
    const currentAttemptQuestions = attemptsMap.get(student.currentAttempt) || []
    let correctCount = 0, answeredCount = 0
    for (const eq of currentAttemptQuestions) {
      if (eq.studentAnswer) { answeredCount++; if (eq.studentAnswer === eq.question.kunci) correctCount++ }
    }
    const attemptHistory = Array.from(attemptsMap.entries()).sort(([a], [b]) => a - b).map(([attemptNum, questions]) => {
      let aCorrect = 0, aAnswered = 0
      for (const eq of questions) { if (eq.studentAnswer) { aAnswered++; if (eq.studentAnswer === eq.question.kunci) aCorrect++ } }
      return {
        attempt: attemptNum, totalQuestions: questions.length, answeredCount: aAnswered, correctCount: aCorrect,
        score: questions.length > 0 ? Math.round((aCorrect / questions.length) * 100) : 0,
        answers: questions.map((eq) => ({
          orderIndex: eq.orderIndex, soal: eq.question.soal, studentAnswer: eq.studentAnswer,
          originalAnswer: eq.studentAnswer, kunci: eq.question.kunci,
          isCorrect: eq.studentAnswer ? eq.studentAnswer === eq.question.kunci : false,
          optionA: eq.question.optionA, optionB: eq.question.optionB, optionC: eq.question.optionC,
          optionD: eq.question.optionD, optionE: eq.question.optionE, pembahasan: eq.question.pembahasan,
        })),
      }
    })
    results.push({
      id: student.id, name: student.name, examStarted: student.examStarted, examFinished: student.examFinished,
      startedAt: student.startedAt, finishedAt: student.finishedAt, timeRemaining: student.timeRemaining,
      tabSwitches: student.tabSwitches, currentAttempt: student.currentAttempt, totalAttempts: attemptsMap.size,
      totalQuestions: currentAttemptQuestions.length, answeredCount, correctCount,
      score: currentAttemptQuestions.length > 0 ? Math.round((correctCount / currentAttemptQuestions.length) * 100) : 0,
      answers: currentAttemptQuestions.map((eq) => ({
        orderIndex: eq.orderIndex, soal: eq.question.soal, studentAnswer: eq.studentAnswer,
        originalAnswer: eq.studentAnswer, kunci: eq.question.kunci,
        isCorrect: eq.studentAnswer ? eq.studentAnswer === eq.question.kunci : false,
        optionA: eq.question.optionA, optionB: eq.question.optionB, optionC: eq.question.optionC,
        optionD: eq.question.optionD, optionE: eq.question.optionE, pembahasan: eq.question.pembahasan,
      })),
      attemptHistory,
    })
  }
  return results
}
