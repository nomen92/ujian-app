import { getAdminResults } from '@/lib/db-turso';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const results = await getAdminResults();
    return NextResponse.json(results);
  } catch (error) {
    console.error('Failed to fetch results:', error);
    return NextResponse.json({ error: 'Failed to fetch results' }, { status: 500 });
  }
}
