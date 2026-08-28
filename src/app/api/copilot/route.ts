import { z } from "zod"; import { DeterministicInventoryProvider } from "@/server/copilot/deterministic-provider";
const schema=z.object({question:z.string().trim().min(3).max(300)});const provider=new DeterministicInventoryProvider();
export async function POST(request:Request){const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return Response.json({error:"Ask a question between 3 and 300 characters."},{status:400});return Response.json(await provider.answer(parsed.data.question),{headers:{"Cache-Control":"no-store"}})}
