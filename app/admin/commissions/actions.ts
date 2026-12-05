"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({percentage:z.coerce.number().min(0).max(100),fixedFeeNaira:z.coerce.number().min(0).max(1000000),feeBearer:z.enum(["organizer","buyer"])});
export async function saveDefaultCommissionAction(formData:FormData){
 const parsed=schema.safeParse({percentage:formData.get("percentage"),fixedFeeNaira:formData.get("fixedFeeNaira"),feeBearer:formData.get("feeBearer")});
 if(!parsed.success)redirect("/admin/commissions?error=invalid");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();if(profile?.role!=="admin")redirect("/account");
 const {data:existing}=await supabase.from("commission_rules").select("id,percentage_bps,fixed_fee,fee_bearer").is("event_id",null).is("organizer_id",null).order("priority",{ascending:false}).limit(1).maybeSingle();
 const values={name:"Default platform commission",percentage_bps:Math.round(parsed.data.percentage*100),fixed_fee:Math.round(parsed.data.fixedFeeNaira*100),fee_bearer:parsed.data.feeBearer,is_active:true,priority:0,created_by:user.id};
 const result=existing?await supabase.from("commission_rules").update(values).eq("id",existing.id):await supabase.from("commission_rules").insert(values);
 if(result.error)redirect("/admin/commissions?error=save");
 await supabase.from("audit_logs").insert({actor_id:user.id,action:"default_commission_updated",entity_type:"commission_rule",entity_id:existing?.id||null,before_data:existing||null,after_data:values});
 redirect("/admin/commissions?saved=1");
}
