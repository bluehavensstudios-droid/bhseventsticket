import { createHash } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({eventId:z.string().uuid(),token:z.string().min(32).max(160),deviceLabel:z.string().max(80).optional()});
export async function POST(request:Request){
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request."},{status:400});}
 const parsed=schema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"Scan a valid ticket QR code."},{status:400});
 try{
  const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
  if(!user)return NextResponse.json({error:"Sign in to check in attendees."},{status:401});
  const tokenHash=createHash("sha256").update(parsed.data.token).digest("hex");
  const {data,error}=await supabase.rpc("check_in_ticket",{target_event_id:parsed.data.eventId,token_hash:tokenHash,device_name:parsed.data.deviceLabel||"organiser-dashboard"});
  if(error)return NextResponse.json({error:error.message},{status:403});
  return NextResponse.json(data);
 }catch{return NextResponse.json({error:"Ticket validation is temporarily unavailable."},{status:500});}
}
