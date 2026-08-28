"use server";
import { revalidatePath } from "next/cache"; import { z } from "zod"; import { db } from "@/server/db/client";
const statusSchema=z.enum(["REVIEWED","RESOLVED"]);
export async function updateAlert(id:number,status:string){const parsed=statusSchema.safeParse(status);if(!parsed.success||!Number.isInteger(id))throw new Error("Invalid alert update");await db.inventoryAlert.update({where:{id},data:{status:parsed.data,reviewedAt:new Date(),resolvedAt:parsed.data==="RESOLVED"?new Date():null}});revalidatePath("/alerts");}
