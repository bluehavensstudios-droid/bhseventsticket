"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
const schema=z.object({name:z.string().trim().min(2).max(100),email:z.string().trim().email().max(254),subject:z.string().trim().min(4).max(140),message:z.string().trim().min(20).max(5000),website:z.string().max(0)});
export async function createSupportMessageAction(formData:FormData){
 const parsed=schema.safeParse({name:formData.get("name"),email:formData.get("email"),subject:formData.get("subject"),message:formData.get("message"),website:formData.get("website")||""});
 if(!parsed.success)redirect("/contact?error=details");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 const admin=createAdminClient();
 const {error}=await admin.from("support_messages").insert({user_id:user?.id||null,name:parsed.data.name,email:parsed.data.email.toLowerCase(),subject:parsed.data.subject,message:parsed.data.message});
 if(error)redirect("/contact?error=send");
 redirect("/contact?sent=1");
}
