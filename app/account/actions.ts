"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({fullName:z.string().trim().min(2).max(100),phone:z.string().trim().max(30).optional()});
export async function updateProfileAction(formData:FormData){
 const parsed=schema.safeParse({fullName:formData.get("fullName"),phone:String(formData.get("phone")||"")||undefined});
 if(!parsed.success)redirect("/account?error=profile");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {error}=await supabase.from("profiles").update({full_name:parsed.data.fullName,phone:parsed.data.phone||null,updated_at:new Date().toISOString()}).eq("id",user.id);
 if(error)redirect("/account?error=profile");
 redirect("/account?saved=1");
}
