'use server';
import {db} from '@/lib/db';
import {auth} from '@clerk/nextjs/server';

interface Record {
  date: string | number | Date;
  id: string;
  text: string;
  amount: number;
  userId: string;
  createdAt: Date;
}

async function getRecords():Promise<{
    records: Record[];
    error?: string;
    }> {
    const {userId} = await auth();
    
    if (!userId) {
       return {records:[],error: 'User not authenticated'};
    }

    
    try {
        const records = await db.record.findMany({
        where: {userId},
        orderBy: {date: 'desc'},
        take: 10,
        });
    
        return {records};
    } catch (error) {
        console.error('Error fetching records:', error);
        return { records:[],error: 'Failed to fetch records'};
    }
}
export default getRecords;
