"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function retryEmailOutboxAction(formData:FormData){
 const id=String(formData.get("outboxId")||"");const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const admin=createAdminClient();const {data:row}=await admin.from("email_outbox").select("id,status").eq("id",id).maybeSingle();
 if(!row||!["failed","pending"].includes(row.status))redirect("/admin/email");
 const {error}=await admin.from("email_outbox").update({status:"pending",attempt_count:0,next_attempt_at:new Date().toISOString(),last_error:null}).eq("id",id);
 if(error)redirect("/admin/email?error=retry");
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"email_outbox_retry_requested",entity_type:"email_outbox",entity_id:id});
 redirect("/admin/email?queued=1");
}
