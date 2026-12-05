import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
const schema=z.object({bankCode:z.string().min(2).max(20),bankName:z.string().min(2).max(100),accountNumber:z.string().regex(/^\d{10}$/)});
export async function POST(request:Request){
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)return NextResponse.json({error:"Payouts are not configured yet."},{status:503});
 let body:unknown;try{body=await request.json();}catch{return NextResponse.json({error:"Invalid request."},{status:400});}
 const parsed=schema.safeParse(body);if(!parsed.success)return NextResponse.json({error:"Enter a valid bank and 10-digit account number."},{status:400});
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {data:organizer}=await supabase.from("organizers").select("id,verification_status,contact_email").eq("owner_id",user.id).maybeSingle();
 if(!organizer)return NextResponse.json({error:"Organiser profile not found."},{status:404});
 if(organizer.verification_status!=="verified")return NextResponse.json({error:"Organiser verification is required before adding payout details."},{status:403});
 try{
  const resolveResponse=await fetch("https://api.paystack.co/bank/resolve?account_number="+encodeURIComponent(parsed.data.accountNumber)+"&bank_code="+encodeURIComponent(parsed.data.bankCode),{headers:{Authorization:"Bearer "+secret},cache:"no-store"});
  const resolved=await resolveResponse.json();if(!resolveResponse.ok||!resolved.status||!resolved.data?.account_name)return NextResponse.json({error:"We couldn't verify that account. Check the bank and account number."},{status:422});
  const recipientResponse=await fetch("https://api.paystack.co/transferrecipient",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({type:"nuban",name:resolved.data.account_name,account_number:parsed.data.accountNumber,bank_code:parsed.data.bankCode,currency:"NGN"})});
  const recipient=await recipientResponse.json();if(!recipientResponse.ok||!recipient.status||!recipient.data?.recipient_code)return NextResponse.json({error:"The bank account was verified but the payout recipient could not be created."},{status:502});
  const admin=createAdminClient();
  const {error}=await admin.from("organizers").update({payout_recipient_code:recipient.data.recipient_code,payout_bank_name:parsed.data.bankName,payout_bank_code:parsed.data.bankCode,payout_account_name:resolved.data.account_name,payout_account_last4:parsed.data.accountNumber.slice(-4)}).eq("id",organizer.id);
  if(error)return NextResponse.json({error:"Unable to save verified payout details."},{status:500});
  return NextResponse.json({accountName:resolved.data.account_name,bankName:parsed.data.bankName,last4:parsed.data.accountNumber.slice(-4)});
 }catch{return NextResponse.json({error:"Bank verification is temporarily unavailable."},{status:502});}
}
