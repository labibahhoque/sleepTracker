import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: 'User not authenticated' }, { status: 401 });
  }

  try {
    const records = await db.record.findMany({
      where: { userId },
      orderBy: { date: 'asc' }, // Sort for ML training
      select: { 
        date: true, 
        amount: true, 
        text: true,
        caffeineIntake: true,
        exerciseDuration: true,
        stressLevel: true,
        screenTime: true,
        alcoholIntake: true,
        roomTemp: true,
        mealTiming: true,
        sleepQuality: true
      },
    });
    return NextResponse.json({ records });
  } catch (error) {
    console.error('Error fetching records:', error);
    return NextResponse.json({ error: 'Failed to fetch records' }, { status: 500 });
  }
}