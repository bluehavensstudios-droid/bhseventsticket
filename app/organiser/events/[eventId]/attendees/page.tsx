import Link from "next/link";

import { redirect,notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function AttendeesPage({params}:{params:Promise<{eventId:string}>}){
 const {eventId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:event}=await supabase.from("events").select("id,title").eq("id",eventId).maybeSingle();if(!event)notFound();
 const {data:tickets}=await supabase.from("tickets").select("public_id,attendee_name,attendee_email,status,issued_at,ticket_types(name),orders(order_number,paid_at)").eq("event_id",eventId).order("issued_at",{ascending:false}).limit(500);
 const rows=tickets||[];const checked=rows.filter(t=>t.status==="checked_in").length;
 return <main className="organiser-dashboard"><header><Link className="brand" href={`/organiser/events/${eventId}`}>← Event workspace</Link><Link href="/organiser">Organiser studio</Link></header><section className="dashboard-content"><div className="eyebrow">ATTENDEE MANAGEMENT</div><h1>{event.title}</h1><div className="attendee-summary"><div><small>TICKETS ISSUED</small><strong>{rows.length}</strong></div><div><small>CHECKED IN</small><strong>{checked}</strong></div><div><small>NOT CHECKED IN</small><strong>{rows.length-checked}</strong></div></div><div className="dashboard-section-heading"><div><h2>Attendee list</h2><p>Ticket-level attendee records and entry status.</p></div><a className="button" href={`/api/organiser/events/${eventId}/attendees.csv`}>Export CSV ↓</a></div>{rows.length?<div className="attendee-table"><div className="attendee-table-head"><span>ATTENDEE</span><span>TICKET</span><span>ENTRY</span></div>{rows.map(ticket=>{const tier=Array.isArray(ticket.ticket_types)?ticket.ticket_types[0]:ticket.ticket_types;return <article key={ticket.public_id}><div><strong>{ticket.attendee_name}</strong><small>{ticket.attendee_email}</small></div><div><strong>{tier?.name||"Admission"}</strong><small>{ticket.public_id}</small></div><span className={ticket.status==="checked_in"?"attendee-checked":"attendee-valid"}>{ticket.status.replace("_"," ")}</span></article>})}</div>:<div className="dashboard-empty">No tickets have been issued for this event yet.</div>}</section></main>;
}
