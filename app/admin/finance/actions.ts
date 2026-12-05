"use server";
import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function requestFullRefundAction(formData:FormData){
 const orderId=String(formData.get("orderId")||"");const refundRequestId=String(formData.get("refundRequestId")||"");const reason=String(formData.get("reason")||"").trim().slice(0,500);
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 if(refundRequestId){const {data:request}=await supabase.from("refund_requests").select("id,order_id,status").eq("id",refundRequestId).eq("order_id",orderId).maybeSingle();if(!request||request.status!=="pending")redirect("/admin/finance?refund_error=request");}
 const {data:order}=await supabase.from("orders").select("id,order_number,status,total_amount,buyer_email,payment_transactions(provider,provider_reference,status)").eq("id",orderId).maybeSingle();
 if(!order||order.status!=="paid")redirect("/admin/finance?refund_error=state");
 const payment=Array.isArray(order.payment_transactions)?order.payment_transactions[0]:order.payment_transactions;
 if(!payment||payment.provider!=="paystack"||payment.status!=="success")redirect("/admin/finance?refund_error=payment");
 const refundReference="RFD-"+randomUUID().replace(/-/g,"").slice(0,24).toUpperCase();
 const admin=createAdminClient();
 const {data:refund,error:insertError}=await admin.from("refunds").insert({order_id:order.id,amount:order.total_amount,reason:reason||"Administrator initiated full refund",status:"requested",requested_by:user.id,provider_reference:refundReference}).select("id").single();
 if(insertError||!refund)redirect("/admin/finance?refund_error=existing");
 if(refundRequestId){
  const {error:linkError}=await admin.from("refund_requests").update({refund_id:refund.id,updated_at:new Date().toISOString()}).eq("id",refundRequestId).eq("status","pending");
  if(linkError){await admin.from("refunds").update({status:"failed",reason:"Unable to link customer refund request"}).eq("id",refund.id).eq("status","requested");redirect("/admin/finance?refund_error=request");}
 }
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret){
  await admin.from("refunds").update({status:"failed",reason:"Paystack is not configured"}).eq("id",refund.id).eq("status","requested");
  if(refundRequestId)await admin.from("refund_requests").update({status:"failed",admin_note:"Refund provider is not configured. Please contact support.",updated_at:new Date().toISOString()}).eq("id",refundRequestId).eq("status","pending");
  redirect("/admin/finance?refund_error=config");
 }
 try{
  const response=await fetch("https://api.paystack.co/refund",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({transaction:payment.provider_reference,amount:order.total_amount,customer_note:reason||"Refund requested by event platform",merchant_note:"Full refund for "+order.order_number,reference:refundReference})});
  const result=await response.json();
  if(!response.ok||!result.status){
   const {data:failedRefund}=await admin.from("refunds").update({status:"failed",reason:String(result.message||"Paystack refund request failed").slice(0,500)}).eq("id",refund.id).eq("status","requested").select("id");
   if(refundRequestId&&failedRefund?.length)await admin.from("refund_requests").update({status:"failed",admin_note:"The payment provider could not start this refund. You may submit a new request or contact support.",updated_at:new Date().toISOString()}).eq("id",refundRequestId).eq("status","pending");
   redirect("/admin/finance?refund_error=provider");
  }
  await admin.from("refunds").update({status:"processing",provider_reference:String(result.data?.id||refundReference)}).eq("id",refund.id).eq("status","requested");
  if(refundRequestId)await admin.from("refund_requests").update({status:"approved",updated_at:new Date().toISOString()}).eq("id",refundRequestId).eq("status","pending");
  await supabase.from("audit_logs").insert({actor_id:user.id,action:"full_refund_requested",entity_type:"order",entity_id:order.id,after_data:{refund_reference:refundReference,amount:order.total_amount,refund_request_id:refundRequestId||null}});
  redirect("/admin/finance?refund_requested=1");
 }catch(error){
  if(error instanceof Error&&error.message==="NEXT_REDIRECT")throw error;
  await admin.from("refunds").update({status:"processing",reason:"Provider response was not received. Verify the refund in Paystack before attempting another refund."}).eq("id",refund.id).eq("status","requested");
  if(refundRequestId)await admin.from("refund_requests").update({status:"approved",admin_note:"The refund request was sent, but provider confirmation is pending. The platform will update this request when Paystack confirms its status.",updated_at:new Date().toISOString()}).eq("id",refundRequestId).eq("status","pending");
  await supabase.from("audit_logs").insert({actor_id:user.id,action:"refund_provider_response_uncertain",entity_type:"order",entity_id:order.id,after_data:{refund_id:refund.id,refund_reference:refundReference}});
  redirect("/admin/finance?refund_error=uncertain");
 }
}

export async function rejectRefundRequestAction(formData:FormData){
 const requestId=String(formData.get("requestId")||"");const note=String(formData.get("adminNote")||"").trim().slice(0,1000);
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const admin=createAdminClient();const {data:request}=await admin.from("refund_requests").select("id,status").eq("id",requestId).maybeSingle();
 if(!request||request.status!=="pending")redirect("/admin/finance");
 const {error}=await admin.from("refund_requests").update({status:"rejected",admin_note:note||"Refund request declined",updated_at:new Date().toISOString()}).eq("id",requestId);
 if(error)redirect("/admin/finance?refund_error=request");
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"customer_refund_request_rejected",entity_type:"refund_request",entity_id:requestId,after_data:{admin_note:note}});
 redirect("/admin/finance?refund_request_updated=1");
}
