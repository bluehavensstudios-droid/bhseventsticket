"use server";
import { createHash,randomBytes } from "crypto";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptTicketToken } from "@/lib/tickets/token-vault";
export async function openTicketWalletAction(formData:FormData){
 const publicId=String(formData.get("publicId")||"");const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const admin=createAdminClient();const {data:ticket}=await admin.from("tickets").select("id,public_id,status,attendee_email,qr_token_ciphertext,qr_token_iv,qr_token_tag,orders!inner(buyer_id)").eq("public_id",publicId).maybeSingle();
 const order=Array.isArray(ticket?.orders)?ticket.orders[0]:ticket?.orders;
 if(!ticket||(!user.email||ticket.attendee_email.toLowerCase()!==user.email.toLowerCase())&&order?.buyer_id!==user.id)redirect("/tickets");
 if(ticket.status==="refunded"||ticket.status==="void"||ticket.qr_token_ciphertext&&ticket.qr_token_iv&&ticket.qr_token_tag)redirect("/tickets");
 const token=randomBytes(32).toString("base64url");const encrypted=encryptTicketToken(token);if(!encrypted)redirect("/tickets?error=token_key");
 const {error}=await admin.from("tickets").update({...encrypted,qr_token_hash:createHash("sha256").update(token).digest("hex")}).eq("id",ticket.id);
 if(error)redirect("/tickets?error=reissue");
 redirect("/tickets/"+encodeURIComponent(ticket.public_id)+"?token="+encodeURIComponent(token));
}
