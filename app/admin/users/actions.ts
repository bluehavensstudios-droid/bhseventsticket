"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function setUserStatusAction(formData:FormData){
 const userId=String(formData.get("userId")||"");const status=String(formData.get("status")||"");
 if(!["active","suspended"].includes(status))redirect("/admin/users");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:admin}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(admin?.role!=="admin")redirect("/account");
 if(userId===user.id)redirect("/admin/users?error=self");
 const {data:before}=await supabase.from("profiles").select("account_status,full_name").eq("id",userId).maybeSingle();if(!before)redirect("/admin/users");
 const {error}=await supabase.from("profiles").update({account_status:status,suspended_at:status==="suspended"?new Date().toISOString():null}).eq("id",userId);
 if(error)redirect("/admin/users?error=save");
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"user_"+status,entity_type:"profile",entity_id:userId,before_data:{status:before.account_status},after_data:{status,name:before.full_name}});
 redirect("/admin/users?updated=1");
}
