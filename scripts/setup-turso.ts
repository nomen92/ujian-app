import { createClient } from '@libsql/client';

const TURSO_URL = 'libsql://ujian-db-nomen92.aws-ap-northeast-1.turso.io';
const TURSO_AUTH_TOKEN = process.env.TURSO_AUTH_TOKEN;

if (!TURSO_AUTH_TOKEN) {
  console.error('TURSO_AUTH_TOKEN is required');
  process.exit(1);
}

const client = createClient({
  url: TURSO_URL,
  authToken: TURSO_AUTH_TOKEN,
});

async function setupTurso() {
  console.log('Connecting to Turso database...');
  console.log('URL:', TURSO_URL);

  // Drop existing tables if they exist (in reverse order of dependencies)
  const dropStatements = [
    'DROP TABLE IF EXISTS "ExamQuestion"',
    'DROP TABLE IF EXISTS "ExamConfig"',
    'DROP TABLE IF EXISTS "Student"',
    'DROP TABLE IF EXISTS "Question"',
    'DROP TABLE IF EXISTS "_prisma_migrations"',
  ];

  for (const stmt of dropStatements) {
    try {
      await client.execute(stmt);
      console.log(`✓ Dropped: ${stmt.match(/"(\w+)"/)?.[1]}`);
    } catch (e) {
      // Table might not exist, that's fine
    }
  }

  // Create tables
  const createStatements = [
    `CREATE TABLE "Question" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "no" INTEGER NOT NULL,
      "topik" TEXT NOT NULL,
      "level" TEXT NOT NULL,
      "soal" TEXT NOT NULL,
      "optionA" TEXT NOT NULL,
      "optionB" TEXT NOT NULL,
      "optionC" TEXT NOT NULL,
      "optionD" TEXT NOT NULL,
      "optionE" TEXT NOT NULL,
      "kunci" TEXT NOT NULL,
      "pembahasan" TEXT
    )`,
    `CREATE TABLE "Student" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "examStarted" BOOLEAN NOT NULL DEFAULT false,
      "examFinished" BOOLEAN NOT NULL DEFAULT false,
      "startedAt" DATETIME,
      "finishedAt" DATETIME,
      "timeRemaining" INTEGER,
      "tabSwitches" INTEGER NOT NULL DEFAULT 0,
      "currentAttempt" INTEGER NOT NULL DEFAULT 1
    )`,
    `CREATE TABLE "ExamQuestion" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "studentId" TEXT NOT NULL,
      "questionId" TEXT NOT NULL,
      "orderIndex" INTEGER NOT NULL,
      "attempt" INTEGER NOT NULL DEFAULT 1,
      "optionOrder" TEXT NOT NULL,
      "studentAnswer" TEXT,
      "openedAt" DATETIME,
      "isOpened" BOOLEAN NOT NULL DEFAULT false,
      "answered" BOOLEAN NOT NULL DEFAULT false,
      CONSTRAINT "ExamQuestion_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "ExamQuestion_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
    )`,
    `CREATE TABLE "ExamConfig" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "totalQuestions" INTEGER NOT NULL,
      "durationMinutes" INTEGER NOT NULL,
      "minViewSeconds" INTEGER NOT NULL,
      "isActive" BOOLEAN NOT NULL DEFAULT true
    )`,
    `CREATE UNIQUE INDEX "Student_name_key" ON "Student"("name")`,
    `CREATE UNIQUE INDEX "ExamQuestion_studentId_questionId_attempt_key" ON "ExamQuestion"("studentId", "questionId", "attempt")`,
  ];

  for (const stmt of createStatements) {
    try {
      await client.execute(stmt);
      const tableName = stmt.match(/"(\w+)"/)?.[1] || 'index';
      console.log(`✓ Created: ${tableName}`);
    } catch (e: any) {
      console.error(`✗ Error: ${e.message}`);
    }
  }

  // Now seed with questions from local SQLite
  console.log('\n--- Seeding data from local SQLite ---');

  // Read questions from local DB
  const { PrismaClient } = await import('@prisma/client');
  const localPrisma = new PrismaClient();

  // Seed Questions
  const questions = await localPrisma.question.findMany();
  console.log(`Found ${questions.length} questions to seed`);

  let questionCount = 0;
  for (const q of questions) {
    try {
      await client.execute({
        sql: `INSERT INTO "Question" ("id", "no", "topik", "level", "soal", "optionA", "optionB", "optionC", "optionD", "optionE", "kunci", "pembahasan") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [q.id, q.no, q.topik, q.level, q.soal, q.optionA, q.optionB, q.optionC, q.optionD, q.optionE, q.kunci, q.pembahasan || null],
      });
      questionCount++;
    } catch (e: any) {
      console.error(`✗ Question ${q.no}: ${e.message}`);
    }
  }
  console.log(`✓ Seeded ${questionCount} questions`);

  // Seed Students
  const students = await localPrisma.student.findMany();
  console.log(`Found ${students.length} students to seed`);

  let studentCount = 0;
  for (const s of students) {
    try {
      await client.execute({
        sql: `INSERT INTO "Student" ("id", "name", "examStarted", "examFinished", "startedAt", "finishedAt", "timeRemaining", "tabSwitches", "currentAttempt") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [s.id, s.name, s.examStarted ? 1 : 0, s.examFinished ? 1 : 0, s.startedAt?.toISOString() || null, s.finishedAt?.toISOString() || null, s.timeRemaining, s.tabSwitches, s.currentAttempt],
      });
      studentCount++;
    } catch (e: any) {
      console.error(`✗ Student ${s.name}: ${e.message}`);
    }
  }
  console.log(`✓ Seeded ${studentCount} students`);

  // Seed ExamConfig
  const configs = await localPrisma.examConfig.findMany();
  for (const c of configs) {
    try {
      await client.execute({
        sql: `INSERT INTO "ExamConfig" ("id", "totalQuestions", "durationMinutes", "minViewSeconds", "isActive") VALUES (?, ?, ?, ?, ?)`,
        args: [c.id, c.totalQuestions, c.durationMinutes, c.minViewSeconds, c.isActive ? 1 : 0],
      });
      console.log(`✓ Seeded exam config`);
    } catch (e: any) {
      console.error(`✗ Config: ${e.message}`);
    }
  }

  // If no config exists, create default
  if (configs.length === 0) {
    try {
      await client.execute({
        sql: `INSERT INTO "ExamConfig" ("id", "totalQuestions", "durationMinutes", "minViewSeconds", "isActive") VALUES ('default', 50, 90, 60, 1)`,
        args: [],
      });
      console.log(`✓ Created default exam config (50 questions, 90 min, 60 sec lock)`);
    } catch (e: any) {
      console.error(`✗ Default config: ${e.message}`);
    }
  }

  await localPrisma.$disconnect();

  // Verify
  console.log('\n--- Verification ---');
  const qCount = await client.execute('SELECT COUNT(*) as count FROM Question');
  const sCount = await client.execute('SELECT COUNT(*) as count FROM Student');
  const cCount = await client.execute('SELECT COUNT(*) as count FROM ExamConfig');
  console.log(`Questions: ${qCount.rows[0].count}`);
  console.log(`Students: ${sCount.rows[0].count}`);
  console.log(`ExamConfig: ${cCount.rows[0].count}`);

  console.log('\n✅ Turso database setup complete!');
}

setupTurso().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});
