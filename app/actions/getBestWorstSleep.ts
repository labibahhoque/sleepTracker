'use server';
import {db} from "@/lib/db";
import {auth} from "@clerk/nextjs/server";

async function getBestWorstSleep() :Promise<{
    bestSleep?:number;
    worstSleep?:number;
    error?:string;
}>{
    const {userId} = await auth();
    if (!userId) {
        return { error: "User not authenticated" };
    }
    try {
        const records = await db.record.findMany({
            where: { userId },
            select:{amount:true}
        });

        if (records.length === 0) {
            return { bestSleep: 0, worstSleep: 0 };
        }

        const bestSleep = Math.max(...records.map(record => record.amount));
        const worstSleep = Math.min(...records.map(record => record.amount));

        return { bestSleep, worstSleep };
    } catch (error) {
        console.error("Error fetching best/worst sleep records:", error);
        return { error: "Failed to fetch best/worst sleep records" };
    }
}
export default getBestWorstSleep;