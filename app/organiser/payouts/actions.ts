"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.string().regex(/^\d+(?:\.\d{1,2})?$/).transform(value=>{const [whole,fraction=""]=value.split(".");return Number(whole)*100+Number((fraction+"00").slice(0,2));}).refine(value=>Number.isSafeInteger(value)&&value>=50000);
export async function requestPayoutAction(formData:FormData){
 const parsed=schema.safeParse(String(formData.get("amount")||""));if(!parsed.success)redirect("/organiser/payouts?error=amount");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data,error}=await supabase.rpc("request_organizer_payout",{requested_amount:parsed.data});
 if(error)redirect("/organiser/payouts?error=request");
 redirect("/organiser/payouts?requested=1");
}
