import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';

const prisma = new PrismaClient();

const STUDENT_NAMES = [
  'Agata Sara Uriana',
  'Bela Agustin',
  'Bertoldina Caroline',
  'Christian Lionel Brayen',
  'Daniel Edison',
  'Dika',
  'Fransiskus Xaverius Devo Sirait',
  'Julia Rianto',
  'Kristivani Letisya',
  'Kristoporus Marchel',
  'Nelsen',
  'Nikolaus Mukvin',
  'Oerlando Khaker',
  'Tisen',
];

async function main() {
  console.log('🌱 Seeding database...');

  // Read Excel file
  const workbook = XLSX.readFile('/home/z/my-project/upload/80_Soal_Agama_Katolik_Kelas_X_SMK_Santo_Petrus.xlsx');
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);

  console.log(`📖 Found ${rows.length} questions in Excel`);

  // Seed questions
  for (const row of rows) {
    await prisma.question.upsert({
      where: { id: `q${row.No}` },
      update: {},
      create: {
        id: `q${row.No}`,
        no: Number(row.No),
        topik: String(row.Topik || ''),
        level: String(row.Level || ''),
        soal: String(row.Soal || ''),
        optionA: String(row.A || ''),
        optionB: String(row.B || ''),
        optionC: String(row.C || ''),
        optionD: String(row.D || ''),
        optionE: String(row.E || ''),
        kunci: String(row.Kunci || ''),
        pembahasan: String(row.Pembahasan || ''),
      },
    });
  }
  console.log('✅ Questions seeded');

  // Seed students
  for (const name of STUDENT_NAMES) {
    await prisma.student.upsert({
      where: { name },
      update: {},
      create: {
        name,
        examStarted: false,
        examFinished: false,
      },
    });
  }
  console.log('✅ Students seeded');

  // Seed exam config
  const existingConfig = await prisma.examConfig.findFirst();
  if (!existingConfig) {
    await prisma.examConfig.create({
      data: {
        totalQuestions: 50,
        durationMinutes: 90,
        minViewSeconds: 60,
        isActive: true,
      },
    });
  }
  console.log('✅ Exam config seeded');

  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
