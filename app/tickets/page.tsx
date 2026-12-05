import Link from "next/link";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function TicketWalletPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:tickets}=await supabase.from("tickets").select("public_id,status,issued_at,attendee_name,events(title,starts_at,venue_name,city),ticket_types(name)").order("issued_at",{ascending:false});
 return <main className="ticket-wallet"><header><Link className="brand" href="/">SONORA<span className="brand-dot">.</span></Link><Link href="/account">Account</Link></header><section><div className="eyebrow">YOUR ADMISSION PASSES</div><h1>Your tickets.</h1><p>All your purchased experiences, together in one place.</p>{tickets?.length?<div className="wallet-list">{tickets.map(ticket=>{const event=Array.isArray(ticket.events)?ticket.events[0]:ticket.events;const tier=Array.isArray(ticket.ticket_types)?ticket.ticket_types[0]:ticket.ticket_types;return <article key={ticket.public_id}><div className="wallet-ticket-date">{event?.starts_at?new Date(event.starts_at).toLocaleDateString("en-NG",{day:"2-digit",month:"short",timeZone:"Africa/Lagos"}):"PASS"}</div><div className="wallet-ticket-info"><strong>{event?.title||"Event ticket"}</strong><small>{tier?.name||"Admission"} · {event?.venue_name||event?.city||"Venue details"}</small><small>{ticket.public_id} · {ticket.status.replace("_"," ")}</small></div><span className={ticket.status==="valid"?"wallet-status":"wallet-status wallet-status-muted"}>{ticket.status==="valid"?"READY":ticket.status==="checked_in"?"USED":ticket.status.toUpperCase()}</span></article>})}</div>:<div className="dashboard-empty"><strong>No tickets yet.</strong><p>Your next unforgettable moment is waiting to be discovered.</p><Link href="/#events">Explore upcoming events ↗</Link></div>}</section></main>;
}
