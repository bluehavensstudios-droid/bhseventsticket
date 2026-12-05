"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({eventId:z.string().uuid(),code:z.string().trim().min(3).max(40).regex(/^[A-Z0-9-]+$/),discountType:z.enum(["percentage","fixed"]),discountValue:z.string().regex(/^\d+(?:\.\d{1,2})?$/),maxRedemptions:z.string().optional(),startsAt:z.string().optional(),expiresAt:z.string().optional()});
function kobo(value:string){const [whole,fraction=""]=value.split(".");return Number(whole)*100+Number((fraction+"00").slice(0,2));}
function date(value:string){return value?new Date(value+":00+01:00").toISOString():null;}
export async function createPromoCodeAction(formData:FormData){
 const parsed=schema.safeParse({eventId:formData.get("eventId"),code:String(formData.get("code")||"").trim().toUpperCase(),discountType:formData.get("discountType"),discountValue:formData.get("discountValue"),maxRedemptions:String(formData.get("maxRedemptions")||""),startsAt:String(formData.get("startsAt")||""),expiresAt:String(formData.get("expiresAt")||"")});
 if(!parsed.success)redirect("/organiser/events/"+String(formData.get("eventId"))+"/promos?error=invalid");
 const value=parsed.data.discountType==="percentage"?Number(parsed.data.discountValue):kobo(parsed.data.discountValue);
 if(!Number.isSafeInteger(value)||value<=0||(parsed.data.discountType==="percentage"&&value>100))redirect("/organiser/events/"+parsed.data.eventId+"/promos?error=value");
 const max=parsed.data.maxRedemptions?Number(parsed.data.maxRedemptions):null;
 if(max!==null&&(!Number.isInteger(max)||max<1||max>1000000))redirect("/organiser/events/"+parsed.data.eventId+"/promos?error=limit");
 const startsAt=parsed.data.startsAt?date(parsed.data.startsAt):null;const expiresAt=parsed.data.expiresAt?date(parsed.data.expiresAt):null;
 if(startsAt&&expiresAt&&new Date(expiresAt)<=new Date(startsAt))redirect("/organiser/events/"+parsed.data.eventId+"/promos?error=date");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {error}=await supabase.from("promo_codes").insert({event_id:parsed.data.eventId,code:parsed.data.code,discount_type:parsed.data.discountType,discount_value:value,max_redemptions:max,starts_at:startsAt,expires_at:expiresAt});
 if(error)redirect("/organiser/events/"+parsed.data.eventId+"/promos?error=duplicate");
 redirect("/organiser/events/"+parsed.data.eventId+"/promos?saved=1");
}
export async function deactivatePromoCodeAction(formData:FormData){
 const eventId=String(formData.get("eventId")||"");const promoId=String(formData.get("promoId")||"");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 await supabase.from("promo_codes").update({is_active:false}).eq("id",promoId).eq("event_id",eventId);
 redirect("/organiser/events/"+eventId+"/promos");
}
