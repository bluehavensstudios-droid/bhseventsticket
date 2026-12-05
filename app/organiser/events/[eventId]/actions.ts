"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function submitEventForReviewAction(formData:FormData){
 const eventId=String(formData.get("eventId")||"");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:event}=await supabase.from("events").select("id,status,starts_at,ends_at").eq("id",eventId).maybeSingle();
 if(!event)redirect("/organiser");
 if(event.status!=="draft"&&event.status!=="rejected")redirect("/organiser/events/"+eventId);
 if(new Date(event.starts_at)<=new Date()||new Date(event.ends_at)<=new Date())redirect("/organiser/events/"+eventId+"?error=date");
 const {count}=await supabase.from("ticket_types").select("id",{count:"exact",head:true}).eq("event_id",eventId);
 if(!count||count<1)redirect("/organiser/events/"+eventId+"?error=tickets");
 const {error}=await supabase.from("events").update({status:"pending_review"}).eq("id",eventId);
 if(error)redirect("/organiser/events/"+eventId+"?error=submit");
 redirect("/organiser/events/"+eventId+"?submitted=1");
}
