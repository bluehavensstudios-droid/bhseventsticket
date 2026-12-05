"use server";
import { redirect } from "next/navigation";
import { supportMessageSchema } from "@/lib/validation/support";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function createSupportMessageAction(formData:FormData){
 const parsed=supportMessageSchema.safeParse({name:formData.get("name"),email:formData.get("email"),subject:formData.get("subject"),message:formData.get("message"),website:formData.get("website")||""});
 if(!parsed.success)redirect("/contact?error=details");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 const admin=createAdminClient();
 const {error}=await admin.rpc("submit_support_message",{target_user_id:user?.id||null,target_name:parsed.data.name,target_email:parsed.data.email,target_subject:parsed.data.subject,target_message:parsed.data.message});
 if(error)redirect("/contact?error="+(error.message.includes("limit")?"rate":"send"));
 redirect("/contact?sent=1");
}
