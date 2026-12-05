"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function processPayoutAction(formData:FormData){
 const payoutId=String(formData.get("payoutId")||"");const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)redirect("/admin/payouts?error=config");
 const {data:payout}=await supabase.from("payouts").select("id,organizer_id,amount,reference,status").eq("id",payoutId).maybeSingle();
 if(!payout||payout.status!=="requested")redirect("/admin/payouts?error=state");
 const {data:organizer}=await supabase.from("organizers").select("display_name,payout_recipient_code,verification_status").eq("id",payout.organizer_id).maybeSingle();
 if(!organizer||organizer.verification_status!=="verified"||!organizer.payout_recipient_code)redirect("/admin/payouts?error=recipient");
 try{
  const response=await fetch("https://api.paystack.co/transfer",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({source:"balance",amount:payout.amount,recipient:organizer.payout_recipient_code,reason:"SONORA organiser payout "+payout.reference,reference:payout.reference})});
  const result=await response.json();
  if(!response.ok||!result.status||!result.data?.transfer_code){
   const admin=createAdminClient();await admin.rpc("fail_organizer_payout",{target_payout:payout.id,reason:String(result.message||"Paystack transfer could not be initiated").slice(0,300)});
   redirect("/admin/payouts?error=transfer");
  }
  const {error}=await supabase.from("payouts").update({status:result.data.status==="otp"?"under_review":"processing",provider_reference:result.data.transfer_code,processed_by:user.id,processed_at:new Date().toISOString()}).eq("id",payout.id);
  if(error)redirect("/admin/payouts?error=save");
  await supabase.from("audit_logs").insert({actor_id:user.id,action:"payout_transfer_started",entity_type:"payout",entity_id:payout.id,after_data:{transfer_code:result.data.transfer_code,amount:payout.amount}});
  redirect("/admin/payouts?started=1");
 }catch(error){
  if(error instanceof Error&&error.message==="NEXT_REDIRECT")throw error;
  redirect("/admin/payouts?error=transfer");
 }
}

export async function finalizePayoutAction(formData:FormData){
 const payoutId=String(formData.get("payoutId")||"");const otp=String(formData.get("otp")||"").trim();
 if(!/^\d{4,8}$/.test(otp))redirect("/admin/payouts?error=otp");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const {data:payout}=await supabase.from("payouts").select("id,status,provider_reference").eq("id",payoutId).maybeSingle();
 if(!payout||payout.status!=="under_review"||!payout.provider_reference)redirect("/admin/payouts?error=state");
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)redirect("/admin/payouts?error=config");
 try{
  const response=await fetch("https://api.paystack.co/transfer/finalize_transfer",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({transfer_code:payout.provider_reference,otp})});
  const result=await response.json();if(!response.ok||!result.status)redirect("/admin/payouts?error=otp");
  await supabase.from("payouts").update({status:"processing"}).eq("id",payout.id);
  await supabase.from("audit_logs").insert({actor_id:user.id,action:"payout_transfer_otp_approved",entity_type:"payout",entity_id:payout.id,after_data:{transfer_code:payout.provider_reference}});
  redirect("/admin/payouts?started=1");
 }catch(error){if(error instanceof Error&&error.message==="NEXT_REDIRECT")throw error;redirect("/admin/payouts?error=otp");}
}
