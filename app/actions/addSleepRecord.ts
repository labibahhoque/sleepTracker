"use server";
import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

interface RecordData {
  text: string;
  amount: number;
  date: string;
}
interface RecordResult {
  data?: RecordData;
  error?: string;
}

async function addSleepRecord(formData: FormData): Promise<RecordResult> {
  const textValue = formData.get("text");
  const amountValue = formData.get("amount");
  const dateValue = formData.get("date");
  const caffeineIntakeValue = formData.get("caffeineIntake");
  const exerciseDurationValue = formData.get("exerciseDuration");
  const stressLevelValue = formData.get("stressLevel");
  const screenTimeValue = formData.get("screenTime");
  const alcoholIntakeValue = formData.get("alcoholIntake");
  const roomTempValue = formData.get("roomTemp");
  const mealTimingValue = formData.get("mealTiming");
  const qualityRatingValue = formData.get("qualityRating");

  if (
    !textValue ||
    textValue === "" ||
    !amountValue ||
    amountValue === "" ||
    !dateValue ||
    dateValue === ""
  ) {
    return { error: "Text, amount or date is missing" };
  }

  const text: string = textValue.toString();
  const amount: number = parseFloat(amountValue.toString());
  const caffeineIntake: number = caffeineIntakeValue ? parseInt(caffeineIntakeValue.toString()) : 0;
  const exerciseDuration: number = exerciseDurationValue ? parseInt(exerciseDurationValue.toString()) : 0;
  const stressLevel: number = stressLevelValue ? parseInt(stressLevelValue.toString()) : 5;
  const screenTime: number = screenTimeValue ? parseInt(screenTimeValue.toString()) : 0;
  const alcoholIntake: number = alcoholIntakeValue ? parseInt(alcoholIntakeValue.toString()) : 0;
  const roomTemp: number = roomTempValue ? parseInt(roomTempValue.toString()) : 20;
  const mealTiming: number = mealTimingValue ? parseFloat(mealTimingValue.toString()) : 3;
  const sleepQuality: number = qualityRatingValue ? parseInt(qualityRatingValue.toString()) : 5;

  let date: string;
  try {
    date = new Date(dateValue.toString()).toISOString();
  } catch (error) {
    console.error("Invalid date format:", error);
    return { error: "Invalid date format" };
  }

  const { userId } = await auth();

  if (!userId) {
    return { error: "User not authenticated" };
  }

  try {
    const existingRecord = await db.record.findFirst({
      where: {
        userId,
        date: date,
      },
    });
    let recordData: RecordData;
    if (existingRecord) {
      const updatedRecord = await db.record.update({
        where: { id: existingRecord.id },
        data: {
          text,
          amount,
          caffeineIntake,
          exerciseDuration,
          stressLevel,
          screenTime,
          alcoholIntake,
          roomTemp,
          mealTiming,
          sleepQuality,
        },
      });
      recordData = {
        text: updatedRecord.text,
        amount: updatedRecord.amount,
        date: updatedRecord.date?.toISOString() || date,
      };
    } else {
      const createdRecord = await db.record.create({
        data: {
          text,
          amount,
          date,
          userId,
          caffeineIntake,
          exerciseDuration,
          stressLevel,
          screenTime,
          alcoholIntake,
          roomTemp,
          mealTiming,
          sleepQuality,
        },
      });
      recordData = {
        text: createdRecord.text,
        amount: createdRecord.amount,
        date: createdRecord.date?.toISOString() || date,
      };
    }
    revalidatePath("/");
    return { data: recordData };
  } catch (error) {
    console.error("Error adding sleep record:", error);
    return { error: "Failed to add sleep record" };
  }
}
export default addSleepRecord;
