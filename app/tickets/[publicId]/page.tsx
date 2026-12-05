import { createHash } from "crypto";

import QRCode from "qrcode";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import PrintTicketButton from "./PrintTicketButton";

export const metadata={robots:{index:false,follow:false}};
export const dynamic = "force-dynamic";
export default async function DigitalTicketPage({params,searchParams}:{params:Promise<{publicId:string}>;searchParams:Promise<{token?:string}>}){
 const [{publicId},{token}]=await Promise.all([params,searchParams]);
 if(!token||token.length<32||token.length>160)notFound();
 const tokenHash=createHash("sha256").update(token).digest("hex");
 const admin=createAdminClient();
 const {data:ticket}=await admin.from("tickets").select("public_id,attendee_name,attendee_email,status,issued_at,event_id,ticket_type_id,design_key,events(title,starts_at,ends_at,venue_name,address,city,country),ticket_types(name)").eq("public_id",publicId).eq("qr_token_hash",tokenHash).maybeSingle();
 if(!ticket)notFound();
 const event=Array.isArray(ticket.events)?ticket.events[0]:ticket.events;
 const tier=Array.isArray(ticket.ticket_types)?ticket.ticket_types[0]:ticket.ticket_types;
 const qr=ticket.status==="refunded"||ticket.status==="void"?null:await QRCode.toDataURL(token,{width:280,margin:2,color:{dark:"#17121f",light:"#ffffff"}});
 const status=ticket.status==="valid"?"VALID FOR ENTRY":ticket.status==="checked_in"?"ALREADY CHECKED IN":ticket.status.toUpperCase();
 return <main className="digital-ticket-page"><header><Link className="brand" href="/">SONORA<span className="brand-dot">.</span></Link><span>DIGITAL ADMISSION</span></header><article className={`digital-ticket digital-ticket-${ticket.design_key}`}><div className="digital-ticket-top"><span>BHSEVENTSTICKET · ADMISSION PASS</span><span className="digital-ticket-status">{status}</span></div><h1>{event?.title||"Your event ticket"}</h1><p className="digital-ticket-tier">{tier?.name||"General admission"}</p><div className="digital-ticket-info"><div><small>ATTENDEE</small><strong>{ticket.attendee_name}</strong></div><div><small>DATE & TIME</small><strong>{event?.starts_at?new Date(event.starts_at).toLocaleString("en-NG",{dateStyle:"full",timeStyle:"short",timeZone:"Africa/Lagos"}):"See event details"}</strong></div><div><small>VENUE</small><strong>{[event?.venue_name,event?.address,event?.city,event?.country].filter(Boolean).join(", ")||"See event details"}</strong></div><div><small>TICKET ID</small><strong>{ticket.public_id}</strong></div></div>{qr?<div className="digital-ticket-qr"><img src={qr} alt="Secure admission QR code"/><strong>Present this code at the entrance</strong><small>Keep this QR code private. It can only be used once.</small></div>:<div className="digital-ticket-revoked">This ticket has been refunded or cancelled and is no longer valid for entry.</div>}<div className="digital-ticket-bottom"><span>ISSUED {new Date(ticket.issued_at).toLocaleDateString("en-NG")}</span><span>SONORA · FEEL THE MOMENT</span></div></article><PrintTicketButton/></main>;
}
