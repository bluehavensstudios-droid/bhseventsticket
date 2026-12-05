"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function reviewOrganiserAction(formData:FormData){
 const id=String(formData.get("organizerId")||"");const decision=String(formData.get("decision")||"");
 if(!["verified","rejected"].includes(decision))redirect("/admin/organisers");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const {data:before}=await supabase.from("organizers").select("id,verification_status,display_name").eq("id",id).maybeSingle();if(!before)redirect("/admin/organisers");
 const {error}=await supabase.from("organizers").update({verification_status:decision,verified_at:decision==="verified"?new Date().toISOString():null}).eq("id",id);
 if(error)redirect("/admin/organisers?error=save");
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"organizer_"+decision,entity_type:"organizer",entity_id:id,before_data:{status:before.verification_status},after_data:{status:decision,name:before.display_name}});
 redirect("/admin/organisers?updated=1");
}
