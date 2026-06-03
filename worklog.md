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
