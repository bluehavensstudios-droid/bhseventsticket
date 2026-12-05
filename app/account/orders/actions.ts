"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
const schema=z.object({orderId:z.string().uuid(),reason:z.string().trim().min(10).max(1500)});
export async function createRefundRequestAction(formData:FormData){
 const parsed=schema.safeParse({orderId:formData.get("orderId"),reason:formData.get("reason")});
 if(!parsed.success)redirect("/account/orders?refund_error=details");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:order}=await supabase.from("orders").select("id,status,buyer_id").eq("id",parsed.data.orderId).eq("buyer_id",user.id).maybeSingle();
 if(!order||order.status!=="paid")redirect("/account/orders?refund_error=order");
 const [{data:existingRequest},{data:existingRefund}]=await Promise.all([
  supabase.from("refund_requests").select("id").eq("order_id",order.id).in("status",["pending","approved"]).maybeSingle(),
  supabase.from("refunds").select("id").eq("order_id",order.id).in("status",["requested","processing","needs_attention"]).maybeSingle()
 ]);
 if(existingRequest||existingRefund)redirect("/account/orders?refund_error=existing");
 const {error}=await supabase.from("refund_requests").insert({order_id:order.id,buyer_id:user.id,reason:parsed.data.reason});
 if(error)redirect("/account/orders?refund_error=send");
 redirect("/account/orders?refund_requested=1");
}
