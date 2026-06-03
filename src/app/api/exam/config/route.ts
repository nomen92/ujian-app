import { getExamConfig } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const config = await getExamConfig();
    return NextResponse.json(config || { totalQuestions: 50, durationMinutes: 90, minViewSeconds: 60 });
  } catch (error) {
    console.error('Failed to fetch config:', error);
    return NextResponse.json({ error: 'Failed to fetch config' }, { status: 500 });
  }
}
