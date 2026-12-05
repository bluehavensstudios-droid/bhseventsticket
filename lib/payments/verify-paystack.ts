import "server-only";
import { randomBytes } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

type PaystackVerifyResponse={status:boolean;message?:string;data?:{status:string;reference:string;amount:number;currency:string;id:number;fees?:number;gateway_response?:string}};
type IssuedTicket={public_id:string;token:string};

function escapeHtml(value:string){return value.replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]||char));}

async function sendTicketEmail(input:{email:string;name:string;orderNumber:string;eventTitle:string;eventDate:string;venue:string;tickets:IssuedTicket[]}){
 const admin=createAdminClient();const apiKey=process.env.RESEND_API_KEY;const from=process.env.EMAIL_FROM;
 if(!apiKey||!from){
  await admin.from("email_logs").insert({recipient:input.email,template_key:"ticket_purchase_confirmation",status:"skipped_missing_configuration",attempt_count:0});
  return;
 }
 const site=process.env.NEXT_PUBLIC_SITE_URL||"https://example.invalid";
 const ticketLinks=input.tickets.map(ticket=>`<li style="margin:12px 0"><strong>${escapeHtml(ticket.public_id)}</strong><br/><a href="${site}/tickets/${encodeURIComponent(ticket.public_id)}?token=${encodeURIComponent(ticket.token)}">View your digital ticket and QR code</a></li>`).join("");
 const html=`<div style="background:#0b0910;color:#f7f3ff;padding:36px 20px;font-family:Arial,sans-serif"><div style="max-width:580px;margin:auto;background:#17121f;border:1px solid #49365e;border-radius:12px;padding:30px"><p style="color:#b795ff;letter-spacing:3px;font-size:11px">BHSEVENTSTICKET</p><h1 style="font-size:30px;margin:12px 0">Your ticket is confirmed.</h1><p style="color:#c7bdcf">Hi ${escapeHtml(input.name)}, your payment has been verified and your tickets are ready.</p><h2>${escapeHtml(input.eventTitle)}</h2><p style="color:#c7bdcf">${escapeHtml(input.eventDate)} · ${escapeHtml(input.venue)}</p><p>Order reference: <strong>${escapeHtml(input.orderNumber)}</strong></p><h3>Your digital tickets</h3><ul>${ticketLinks}</ul><p style="color:#9f95aa;font-size:12px">Keep your ticket QR code private. Each ticket can only be checked in once.</p></div></div>`;
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({from,to:[input.email],subject:"Your ticket is confirmed — "+input.eventTitle,html}),cache:"no-store"});
 const result=await response.json();
 await admin.from("email_logs").insert({recipient:input.email,template_key:"ticket_purchase_confirmation",provider:"resend",provider_id:result.id||null,status:response.ok?"sent":"failed",attempt_count:1,last_error:response.ok?null:JSON.stringify(result).slice(0,1000),sent_at:response.ok?new Date().toISOString():null});
 if(!response.ok)throw new Error("Ticket email delivery failed");
}

export async function verifyAndCompletePaystackPayment(reference:string){
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)throw new Error("Paystack is not configured");
 const response=await fetch("https://api.paystack.co/transaction/verify/"+encodeURIComponent(reference),{headers:{"Authorization":"Bearer "+secret},cache:"no-store"});
 const verified=await response.json() as PaystackVerifyResponse;
 if(!response.ok||!verified.status||!verified.data||verified.data.status!=="success"||verified.data.reference!==reference)throw new Error("Payment has not been verified as successful");
 if(verified.data.currency!=="NGN"||!Number.isSafeInteger(verified.data.amount))throw new Error("Payment currency or amount is invalid");

 const admin=createAdminClient();
 const {data:payment,error:paymentError}=await admin.from("payment_transactions").select("id,order_id,amount,currency,status").eq("provider_reference",reference).maybeSingle();
 if(paymentError||!payment)throw new Error("Payment reference is not recognised by this platform");
 if(payment.amount!==verified.data.amount||payment.currency!==verified.data.currency)throw new Error("Verified payment does not match the order amount");
 if(payment.status==="success")return {status:"already_processed",orderId:payment.order_id};
 const {data:order,error:orderError}=await admin.from("orders").select("id,order_number,buyer_id,buyer_name,buyer_email,event_id,reservation_expires_at").eq("id",payment.order_id).maybeSingle();
 if(orderError||!order)throw new Error("Order record could not be found");
 if(!order.reservation_expires_at||new Date(order.reservation_expires_at)<=new Date())throw new Error("Ticket reservation expired. Payment requires review and refund.");

 const {data:items,error:itemsError}=await admin.from("order_items").select("id,quantity").eq("order_id",order.id);
 if(itemsError||!items)throw new Error("Order items could not be loaded");
 const tokens: {order_item_id:string;token:string}[]=[];
 for(const item of items){for(let index=0;index<item.quantity;index++){tokens.push({order_item_id:item.id,token:randomBytes(32).toString("base64url")});}}
 const {data:completion,error:completionError}=await admin.rpc("complete_paid_order",{
  target_reference:reference,provider_id:String(verified.data.id),paid_amount:verified.data.amount,ticket_tokens:tokens,
 });
 if(completionError)throw new Error(completionError.message);
 await admin.rpc("assign_ticket_designs",{target_order_id:order.id});
 if(Number.isSafeInteger(verified.data.fees)&&Number(verified.data.fees)>=0){await admin.rpc("record_gateway_fee",{target_reference:reference,gateway_fee_amount:verified.data.fees});}
 if(completion?.status==="already_processed")return {status:"already_processed",orderId:order.id};
 const tickets=(completion?.tickets||[]) as IssuedTicket[];
 const {data:event}=await admin.from("events").select("title,starts_at,venue_name,address,city,country").eq("id",order.event_id).maybeSingle();
 if(order.buyer_id){await admin.from("notifications").insert({user_id:order.buyer_id,type:"ticket_purchase",title:"Your tickets are ready",body:"Your payment was verified and your digital tickets have been issued.",action_url:"/tickets"});}
 if(tickets.length){
  try {
   await sendTicketEmail({email:order.buyer_email,name:order.buyer_name,orderNumber:order.order_number,eventTitle:event?.title||"Your event",eventDate:event?.starts_at?new Date(event.starts_at).toLocaleString("en-NG",{dateStyle:"full",timeStyle:"short",timeZone:"Africa/Lagos"}):"See event details",venue:[event?.venue_name,event?.address,event?.city,event?.country].filter(Boolean).join(", ")||"See event details",tickets});
  } catch {
   // Payment and ticket issuance are already committed; delivery failure is recorded for support follow-up.
  }
 }
 return {status:"processed",orderId:order.id,ticketCount:tickets.length};
}


export async function completeFreeOrder(reference:string){
 const admin=createAdminClient();
 const {data:payment}=await admin.from("payment_transactions").select("order_id,amount,status").eq("provider_reference",reference).maybeSingle();
 if(!payment||payment.amount!==0)throw new Error("This is not a valid free order");
 await admin.from("payment_transactions").update({provider:"free"}).eq("provider_reference",reference);
 if(payment.status==="success")return {status:"already_processed",orderId:payment.order_id};
 const {data:order}=await admin.from("orders").select("id,order_number,buyer_id,buyer_name,buyer_email,event_id,reservation_expires_at").eq("id",payment.order_id).maybeSingle();
 if(!order||!order.reservation_expires_at||new Date(order.reservation_expires_at)<=new Date())throw new Error("The free ticket reservation has expired");
 const {data:items,error}=await admin.from("order_items").select("id,quantity").eq("order_id",order.id);
 if(error||!items)throw new Error("Unable to load free order items");
 const tokens:{order_item_id:string;token:string}[]=[];
 for(const item of items){for(let index=0;index<item.quantity;index++)tokens.push({order_item_id:item.id,token:randomBytes(32).toString("base64url")});}
 const {data:completion,error:completionError}=await admin.rpc("complete_paid_order",{target_reference:reference,provider_id:"FREE-"+reference,paid_amount:0,ticket_tokens:tokens});
 if(completionError)throw new Error(completionError.message);
 await admin.rpc("assign_ticket_designs",{target_order_id:order.id});
 const tickets=(completion?.tickets||[]) as IssuedTicket[];
 const {data:event}=await admin.from("events").select("title,starts_at,venue_name,address,city,country").eq("id",order.event_id).maybeSingle();
 if(order.buyer_id){await admin.from("notifications").insert({user_id:order.buyer_id,type:"ticket_purchase",title:"Your free tickets are ready",body:"Your free digital tickets have been issued.",action_url:"/tickets"});}
 if(tickets.length){try{await sendTicketEmail({email:order.buyer_email,name:order.buyer_name,orderNumber:order.order_number,eventTitle:event?.title||"Your event",eventDate:event?.starts_at?new Date(event.starts_at).toLocaleString("en-NG",{dateStyle:"full",timeStyle:"short",timeZone:"Africa/Lagos"}):"See event details",venue:[event?.venue_name,event?.address,event?.city,event?.country].filter(Boolean).join(", ")||"See event details",tickets});}catch{/* Email delivery failure is recorded; the free tickets remain issued. */}}
 return {status:"processed",orderId:order.id,ticketCount:tickets.length};
}
