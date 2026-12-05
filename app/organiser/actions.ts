"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({displayName:z.string().trim().min(2).max(120),contactEmail:z.string().trim().email().max(254),phone:z.string().trim().max(30).optional(),description:z.string().trim().max(2000).optional(),country:z.string().trim().min(2).max(80),location:z.string().trim().max(120).optional()});
function slugify(value:string){return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)||"organiser";}
export async function createOrganiserAction(formData:FormData){
 const parsed=schema.safeParse({displayName:formData.get("displayName"),contactEmail:formData.get("contactEmail"),phone:formData.get("phone")||undefined,description:formData.get("description")||undefined,country:formData.get("country"),location:formData.get("location")||undefined});
 if(!parsed.success)redirect("/organiser/start?error=invalid");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/auth/sign-in");
 const {data:existing}=await supabase.from("organizers").select("id").eq("owner_id",user.id).maybeSingle();
 if(existing)redirect("/organiser");
 const slug=slugify(parsed.data.displayName)+"-"+user.id.slice(0,6);
 const {error}=await supabase.from("organizers").insert({owner_id:user.id,display_name:parsed.data.displayName,slug,contact_email:parsed.data.contactEmail,phone:parsed.data.phone||null,description:parsed.data.description||null,country:parsed.data.country,location:parsed.data.location||null});
 if(error)redirect("/organiser/start?error=save");
 redirect("/organiser");
}