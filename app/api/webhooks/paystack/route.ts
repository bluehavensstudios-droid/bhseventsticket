import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyAndCompletePaystackPayment } from "@/lib/payments/verify-paystack";

export async function POST(request:Request){
 const secret=process.env.PAYSTACK_SECRET_KEY;
 if(!secret)return NextResponse.json({error:"Webhook is not configured."},{status:503});
 const modernSignature=request.headers.get("paystack-signature");
 const legacySignature=request.headers.get("x-paystack-signature");
 const signature=modernSignature||legacySignature;
 if(!signature)return NextResponse.json({error:"Missing signature."},{status:401});
 const signingSecret=modernSignature?(process.env.PAYSTACK_WEBHOOK_SECRET||secret):secret;
 const raw=await request.text();
 const expected=createHmac("sha512",signingSecret).update(raw).digest("hex");
 const provided=Buffer.from(signature,"utf8"),calculated=Buffer.from(expected,"utf8");
 if(provided.length!==calculated.length||!timingSafeEqual(provided,calculated))return NextResponse.json({error:"Invalid webhook signature."},{status:401});
 let event:{event?:string;data?:{reference?:string;transfer_code?:string;reason?:string;transaction_reference?:string;refund_reference?:string;amount?:number;status?:string}};
 try{event=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid payload."},{status:400});}
 if(!event.data?.reference)return NextResponse.json({received:true});
 if(["transfer.success","transfer.failed","transfer.reversed"].includes(event.event||"")){
  const admin=createAdminClient();
  const {data:payout}=await admin.from("payouts").select("id,organizer_id,status,amount").eq("reference",event.data.reference).maybeSingle();
  if(!payout)return NextResponse.json({received:true});
  if(event.event==="transfer.success"){
   if(payout.status!=="paid"){
    await admin.rpc("complete_organizer_payout",{target_payout:payout.id,transfer_code:event.data.transfer_code||event.data.reference});
    const {data:organizer}=await admin.from("organizers").select("owner_id").eq("id",payout.organizer_id).maybeSingle();
    if(organizer?.owner_id)await admin.from("notifications").insert({user_id:organizer.owner_id,type:"payout_paid",title:"Your payout has been sent",body:"Your organiser payout has been marked as paid.",action_url:"/organiser/payouts"});
   }
  }else if(payout.status!=="failed"&&payout.status!=="paid"){
   await admin.rpc("fail_organizer_payout",{target_payout:payout.id,reason:String(event.data.reason||"Paystack transfer failed").slice(0,300)});
  }
  return NextResponse.json({received:true});
 }
 if((event.event||"").startsWith("refund.")){
  const transactionReference=event.data.transaction_reference||event.data.reference;
  if(!transactionReference)return NextResponse.json({received:true});
  const admin=createAdminClient();
  const {data:payment}=await admin.from("payment_transactions").select("order_id").eq("provider_reference",transactionReference).maybeSingle();
  if(!payment)return NextResponse.json({received:true});
  const {data:refund}=await admin.from("refunds").select("id,status,amount,provider_reference").eq("order_id",payment.order_id).in("status",["requested","processing","needs_attention"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(!refund)return NextResponse.json({received:true});
  if(event.event==="refund.processed"){
   await admin.rpc("complete_order_refund",{target_transaction_reference:transactionReference,target_refund_reference:event.data.refund_reference||null});
    await admin.from("refund_requests").update({status:"completed",updated_at:new Date().toISOString()}).eq("refund_id",refund.id).in("status",["pending","approved"]);
  }else if(event.event==="refund.failed"){
   await admin.from("refunds").update({status:"failed",provider_reference:event.data.refund_reference||refund.provider_reference,processed_at:new Date().toISOString(),reason:"Paystack reported that the refund failed"}).eq("id",refund.id);
   await admin.from("refund_requests").update({status:"failed",admin_note:"The payment provider reported that this refund could not be completed. You may submit a new request or contact support.",updated_at:new Date().toISOString()}).eq("refund_id",refund.id).in("status",["pending","approved"]);
  }else if(event.event==="refund.needs-attention"){
   await admin.from("refunds").update({status:"needs_attention",provider_reference:event.data.refund_reference||refund.provider_reference,reason:"Paystack requires customer bank details to continue this refund"}).eq("id",refund.id);
  }else{
   await admin.from("refunds").update({status:"processing",provider_reference:event.data.refund_reference||refund.provider_reference}).eq("id",refund.id);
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
