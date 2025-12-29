'use server';
import { db } from "@/lib/db";
import {auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

async function deleteRecord(recordId: string): Promise<{
    message?: string;
    error?: string;
}>{
    const { userId } = await auth();
    if (!userId) {
        return { error: "User not authenticated" };
    }

    try {
        await db.record.delete({
            where: { id: recordId, userId },
        });

        revalidatePath('/');

        return { message: "Record deleted successfully" };
    } catch (error) {
        console.error("Error deleting record:", error);
        return { error: "Failed to delete record" };
    }
}
export default deleteRecord;