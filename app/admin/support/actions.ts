"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function updateSupportMessageAction(formData:FormData){
 const id=String(formData.get("messageId")||"");const status=String(formData.get("status")||"");
 if(!["open","in_progress","closed"].includes(status))redirect("/admin/support");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const admin=createAdminClient();await admin.from("support_messages").update({status,updated_at:new Date().toISOString()}).eq("id",id);
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"support_message_status_updated",entity_type:"support_message",entity_id:id,after_data:{status}});
 redirect("/admin/support");
}
