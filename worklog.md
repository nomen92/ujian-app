# Worklog

---
Task ID: 1
Agent: Main Agent
Task: Fix answer mismatch bug, update admin review, and deploy app online

Work Log:
- Analyzed the full answer flow: start → display → select → store → grade → admin review
- Identified the root cause of answer mismatch: options displayed with original labels (A,B,C,D,E) in shuffled order, causing confusion
- Removed letter label prefix from exam option display
- Added `if (!text) return null` to skip empty options
- Updated admin review display to show answer text without letter prefix
- Preserved all punctuation in option text - no text modification

Stage Summary:
- Answer mismatch bug fixed by removing confusing letter labels from display
- Admin review shows answer text directly

---
Task ID: 2
Agent: Main Agent
Task: Add reopen exam feature - allow students to retake exam while preserving previous attempt data

Work Log:
- Updated Prisma schema: added `currentAttempt` (Int, default 1) to Student model, `attempt` (Int, default 1) to ExamQuestion model
- Changed ExamQuestion unique constraint from `@@unique([studentId, questionId])` to `@@unique([studentId, questionId, attempt])`
- Created `/api/exam/reopen/route.ts` - increments currentAttempt, resets exam state (started/finished), keeps old data
- Updated `/api/exam/start/route.ts` - filters by currentAttempt when resuming, creates new exam questions with attempt number
- Updated `/api/exam/submit/route.ts` - calculates score only for current attempt
- Updated `/api/admin/results/route.ts` - returns attemptHistory array with all attempts, each with its own score/answers
- Updated `/api/students/route.ts` - returns currentAttempt, totalAttempts, hasPreviousAttempt fields
- Updated admin UI: added "Buka Ulang" (Reopen) button for finished students, "Percobaan" column in table, attempt history selector in detail dialog
- Added AttemptSelector component for switching between attempt views in admin detail dialog
- Added AttemptData interface for type safety
- Updated StudentInfo interface with currentAttempt, totalAttempts, hasPreviousAttempt fields
- Updated login UI to show "Percobaan ke-X" badge for reopened students
- Tested reopen flow: marked student as finished → reopened → verified old data preserved → verified new attempt starts correctly
- Cleaned up test data, reset all students to fresh state

Stage Summary:
- Reopen exam feature fully implemented and tested
- Data from previous attempts is preserved in the database
- Admin can see all attempt history with scores in the detail dialog
- Students see "Percobaan ke-X" badge when they have been reopened
- Three admin actions available: Detail (view answers), Buka Ulang (reopen for retake), Reset (delete all data)

---
Task ID: 3
Agent: Main Agent
Task: Deploy app to Vercel with Turso cloud database

Work Log:
- Identified SQLite incompatibility with Vercel serverless architecture
- Chose Turso as cloud SQLite database (compatible with Prisma)
- Installed @prisma/adapter-libsql@6 and @libsql/client packages
- Updated src/lib/db.ts to auto-detect Turso vs local SQLite
- Updated next.config.ts: removed output:standalone, added serverExternalPackages
- Updated prisma/schema.prisma: added schemaEngineDriverAdapters preview feature
- Updated vercel.json: simplified build command
- Fixed adapter version mismatch (7.x vs 6.x Prisma compatibility)
- Created scripts/setup-turso.ts for Turso database setup and data seeding
- Successfully pushed schema and seeded 80 questions + 14 students to Turso
- Verified Next.js build works with Turso configuration
- Created push-to-github.sh script for easy deployment
- Cleaned up .gitignore to exclude db files, examples, mini-services, etc.
- Created .env.example for documentation

Stage Summary:
- Turso cloud database fully configured and seeded with all data
- App code updated to support both local SQLite and Turso cloud
- Build verified working with Turso configuration
- GitHub push requires user's Personal Access Token (script provided)
- Vercel deployment ready once code is pushed to GitHub
