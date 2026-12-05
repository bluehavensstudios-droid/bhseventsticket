import "server-only";
import { createCipheriv,createDecipheriv,randomBytes } from "crypto";
import { createHash } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

function tokenKey():Buffer|null{
 const value=process.env.TICKET_TOKEN_ENCRYPTION_KEY||"";
 if(/^[0-9a-f]{64}$/i.test(value))return Buffer.from(value,"hex");
 const decoded=Buffer.from(value,"base64");return decoded.length===32?decoded:null;
}
export function encryptTicketToken(token:string){
 const key=tokenKey();if(!key)return null;
 const iv=randomBytes(12);const cipher=createCipheriv("aes-256-gcm",key,iv);
 const ciphertext=Buffer.concat([cipher.update(token,"utf8"),cipher.final()]);
 return {qr_token_ciphertext:ciphertext.toString("base64"),qr_token_iv:iv.toString("base64"),qr_token_tag:cipher.getAuthTag().toString("base64")};
}
export function decryptTicketToken(row:{qr_token_ciphertext:string|null;qr_token_iv:string|null;qr_token_tag:string|null}){
 const key=tokenKey();if(!key||!row.qr_token_ciphertext||!row.qr_token_iv||!row.qr_token_tag)return null;
 try{
  const decipher=createDecipheriv("aes-256-gcm",key,Buffer.from(row.qr_token_iv,"base64"));
  decipher.setAuthTag(Buffer.from(row.qr_token_tag,"base64"));
  return Buffer.concat([decipher.update(Buffer.from(row.qr_token_ciphertext,"base64")),decipher.final()]).toString("utf8");
 }catch{return null;}
}
export async function storeIssuedTicketTokens(tickets:{public_id:string;token:string}[]){
 const admin=createAdminClient();
 for(const ticket of tickets){
  const encrypted=encryptTicketToken(ticket.token);if(!encrypted)continue;
  const qr_token_hash=createHash("sha256").update(ticket.token).digest("hex");
  await admin.from("tickets").update({...encrypted,qr_token_hash}).eq("public_id",ticket.public_id);
 }
}
