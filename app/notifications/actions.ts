"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function markNotificationReadAction(formData:FormData){
 const id=String(formData.get("notificationId")||"");const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("id",id).eq("user_id",user.id);
 redirect("/notifications");
}
export async function markAllNotificationsReadAction(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 await supabase.from("notifications").update({read_at:new Date().toISOString()}).eq("user_id",user.id).is("read_at",null);
 redirect("/notifications");
}
