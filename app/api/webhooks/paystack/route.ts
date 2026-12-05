import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyAndCompletePaystackPayment } from "@/lib/payments/verify-paystack";

export async function POST(request:Request){
 const secret=process.env.PAYSTACK_SECRET_KEY;
 if(!secret)return NextResponse.json({error:"Webhook is not configured."},{status:503});
 const signature=request.headers.get("x-paystack-signature");
 if(!signature)return NextResponse.json({error:"Missing signature."},{status:401});
 const raw=await request.text();
 const expected=createHmac("sha512",secret).update(raw).digest("hex");
 const provided=Buffer.from(signature,"utf8"),calculated=Buffer.from(expected,"utf8");
 if(provided.length!==calculated.length||!timingSafeEqual(provided,calculated))return NextResponse.json({error:"Invalid webhook signature."},{status:401});
 let event:{event?:string;data?:{reference?:string;transfer_code?:string;reason?:string}};
 try{event=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid payload."},{status:400});}
 if(!event.data?.reference)return NextResponse.json({received:true});
 if(["transfer.success","transfer.failed","transfer.reversed"].includes(event.event||"")){
  const admin=createAdminClient();
  const {data:payout}=await admin.from("payouts").select("id,organizer_id,status,amount").eq("reference",event.data.reference).maybeSingle();
  if(!payout)return NextResponse.json({received:true});
  if(event.event==="transfer.success"){
   if(payout.status!=="paid"){
    await admin.from("payouts").update({status:"paid",provider_reference:event.data.transfer_code||null,processed_at:new Date().toISOString()}).eq("id",payout.id);
    const {data:organizer}=await admin.from("organizers").select("owner_id").eq("id",payout.organizer_id).maybeSingle();
    if(organizer?.owner_id)await admin.from("notifications").insert({user_id:organizer.owner_id,type:"payout_paid",title:"Your payout has been sent",body:"Your organiser payout has been marked as paid.",action_url:"/organiser/payouts"});
   }
  }else if(payout.status!=="failed"&&payout.status!=="paid"){
   await admin.rpc("fail_organizer_payout",{target_payout:payout.id,reason:String(event.data.reason||"Paystack transfer failed").slice(0,300)});
  }
  return NextResponse.json({received:true});
 }
 if(event.event!=="charge.success")return NextResponse.json({received:true});
 try{
  await verifyAndCompletePaystackPayment(event.data.reference);
  return NextResponse.json({received:true});
 }catch(error){
  const message=error instanceof Error?error.message:"Payment processing failed";
  return NextResponse.json({error:message},{status:500});
 }
}
