import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { completeFreeOrder } from "@/lib/payments/verify-paystack";

const schema=z.object({
 eventSlug:z.string().min(1).max(100),
 buyerName:z.string().trim().min(2).max(100),
 buyerEmail:z.string().trim().email().max(254),
 buyerPhone:z.string().trim().max(30).optional(),
 promoCode:z.string().trim().max(40).optional(),
 items:z.array(z.object({ticketTypeId:z.string().uuid(),quantity:z.number().int().min(1).max(10)})).min(1).max(12),
});
export async function POST(request:Request){

 let input:unknown;try{input=await request.json();}catch{return NextResponse.json({error:"Invalid request body."},{status:400});}
 const parsed=schema.safeParse(input);if(!parsed.success)return NextResponse.json({error:"Check your contact details and ticket selection."},{status:400});
 try{
  const supabase=await createClient();
  const {data:checkout,error}=await supabase.rpc("create_checkout_order_with_promo",{
   target_event_slug:parsed.data.eventSlug,buyer_full_name:parsed.data.buyerName,
   buyer_email_address:parsed.data.buyerEmail,buyer_phone_number:parsed.data.buyerPhone||"",
   requested_items:parsed.data.items.map(item=>({ticket_type_id:item.ticketTypeId,quantity:item.quantity})),
   promo_code_input:parsed.data.promoCode||null,
  });
  if(error||!checkout)return NextResponse.json({error:error?.message||"Unable to reserve these tickets."},{status:409});
  if(Number(checkout.amount)===0){
   const completed=await completeFreeOrder(checkout.reference);
   return NextResponse.json({free:true,orderId:completed.orderId});
  }
  const secret=process.env.PAYSTACK_SECRET_KEY;
  if(!secret){const admin=createAdminClient();await admin.rpc("release_checkout_order",{target_reference:checkout.reference,reason_text:"paystack_not_configured"});return NextResponse.json({error:"Paid checkout is not configured yet."},{status:503});}

  const site=process.env.NEXT_PUBLIC_SITE_URL||new URL(request.url).origin;
  const response=await fetch("https://api.paystack.co/transaction/initialize",{
   method:"POST",headers:{"Authorization":"Bearer "+secret,"Content-Type":"application/json"},
   body:JSON.stringify({email:parsed.data.buyerEmail,amount:checkout.amount,reference:checkout.reference,currency:"NGN",
    callback_url:site+"/checkout/verify?reference="+encodeURIComponent(checkout.reference),
    metadata:{order_id:checkout.order_id,platform:"BHSEventsTicket"}}),
   cache:"no-store",
  });
  const payload=await response.json();
  if(!response.ok||!payload.status||payload.data?.reference!==checkout.reference||!payload.data?.authorization_url){
   const admin=createAdminClient();await admin.rpc("release_checkout_order",{target_reference:checkout.reference,reason_text:"paystack_initialization_failed"});
   return NextResponse.json({error:"The payment provider could not start checkout. Your ticket reservation has been released."},{status:502});
  }
  const admin=createAdminClient();
  const {error:updateError}=await admin.from("payment_transactions").update({authorization_url:payload.data.authorization_url,status:"pending",gateway_response:{initialized:true}}).eq("provider_reference",checkout.reference);
  if(updateError){await admin.rpc("release_checkout_order",{target_reference:checkout.reference,reason_text:"payment_record_update_failed"});return NextResponse.json({error:"Unable to prepare payment. Please try again."},{status:500});}
  const {data:order}=await admin.from("orders").select("subtotal,discount_amount,platform_fee,total_amount,currency").eq("id",checkout.order_id).maybeSingle();
  return NextResponse.json({authorizationUrl:payload.data.authorization_url,reference:checkout.reference,subtotal:order?.subtotal??0,discount:order?.discount_amount??0,platformFee:Math.max(0,(order?.total_amount??0)-((order?.subtotal??0)-(order?.discount_amount??0))),amount:order?.total_amount??checkout.amount,currency:order?.currency??"NGN"});
 }catch(error){
  const message=error instanceof Error?error.message:"Unexpected checkout error.";
  return NextResponse.json({error:message.includes("Supabase")?"Checkout database is not configured yet.":"Unable to start checkout right now."},{status:500});
 }
}
