"use server";
import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function requestFullRefundAction(formData:FormData){
 const orderId=String(formData.get("orderId")||"");const reason=String(formData.get("reason")||"").trim().slice(0,500);
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const {data:order}=await supabase.from("orders").select("id,order_number,status,total_amount,buyer_email,payment_transactions(provider,provider_reference,status)").eq("id",orderId).maybeSingle();
 if(!order||order.status!=="paid")redirect("/admin/finance?refund_error=state");
 const payment=Array.isArray(order.payment_transactions)?order.payment_transactions[0]:order.payment_transactions;
 if(!payment||payment.provider!=="paystack"||payment.status!=="success")redirect("/admin/finance?refund_error=payment");
 const refundReference="RFD-"+randomUUID().replace(/-/g,"").slice(0,24).toUpperCase();
 const admin=createAdminClient();
 const {data:refund,error:insertError}=await admin.from("refunds").insert({order_id:order.id,amount:order.total_amount,reason:reason||"Administrator initiated full refund",status:"requested",requested_by:user.id,provider_reference:refundReference}).select("id").single();
 if(insertError||!refund)redirect("/admin/finance?refund_error=existing");
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret){await admin.from("refunds").update({status:"failed",reason:"Paystack is not configured"}).eq("id",refund.id);redirect("/admin/finance?refund_error=config");}
 try{
  const response=await fetch("https://api.paystack.co/refund",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({transaction:payment.provider_reference,amount:order.total_amount,customer_note:reason||"Refund requested by event platform",merchant_note:"Full refund for "+order.order_number,reference:refundReference})});
  const result=await response.json();
  if(!response.ok||!result.status){await admin.from("refunds").update({status:"failed",reason:String(result.message||"Paystack refund request failed").slice(0,500)}).eq("id",refund.id);redirect("/admin/finance?refund_error=provider");}
  await admin.from("refunds").update({status:"processing",provider_reference:String(result.data?.id||refundReference)}).eq("id",refund.id);
  await supabase.from("audit_logs").insert({actor_id:user.id,action:"full_refund_requested",entity_type:"order",entity_id:order.id,after_data:{refund_reference:refundReference,amount:order.total_amount}});
  redirect("/admin/finance?refund_requested=1");
 }catch(error){if(error instanceof Error&&error.message==="NEXT_REDIRECT")throw error;await admin.from("refunds").update({status:"failed",reason:"Unable to reach Paystack"}).eq("id",refund.id);redirect("/admin/finance?refund_error=provider");}
}
