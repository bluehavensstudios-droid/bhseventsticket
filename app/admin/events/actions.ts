"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
async function requireAdmin(){const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");const {data}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(data?.role!=="admin")redirect("/account");return {supabase,user};}
export async function moderateEventAction(formData:FormData){
 const eventId=String(formData.get("eventId")||"");const decision=String(formData.get("decision")||"");const moderationNote=String(formData.get("moderationNote")||"").trim().slice(0,1000);
 if(!["published","rejected"].includes(decision))redirect("/admin/events");
 if(decision==="rejected"&&moderationNote.length<5)redirect("/admin/events?error=note");
 const {supabase,user}=await requireAdmin();
 const {data:before}=await supabase.from("events").select("id,status,title,organizer_id").eq("id",eventId).maybeSingle();if(!before)redirect("/admin/events");
 const {error}=await supabase.from("events").update({status:decision,moderation_note:decision==="rejected"?moderationNote:null,...(decision==="published"?{published_at:new Date().toISOString()}:{})}).eq("id",eventId);
 if(error)redirect("/admin/events?error=save");
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"event_"+decision,entity_type:"event",entity_id:eventId,before_data:{status:before.status},after_data:{status:decision,title:before.title,moderation_note:decision==="rejected"?moderationNote:null}});
 redirect("/admin/events?updated=1");
}
