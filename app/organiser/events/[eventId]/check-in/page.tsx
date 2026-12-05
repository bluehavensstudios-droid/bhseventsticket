import Link from "next/link";

import { redirect,notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TicketScanner from "./TicketScanner";
export const dynamic = "force-dynamic";
export default async function CheckInPage({params}:{params:Promise<{eventId:string}>}){
 const {eventId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:event}=await supabase.from("events").select("id,title,starts_at,organizers!inner(owner_id)").eq("id",eventId).maybeSingle();const organizer=Array.isArray(event?.organizers)?event.organizers[0]:event?.organizers;if(!event||organizer?.owner_id!==user.id)notFound();
 return <main className="organiser-dashboard"><header><Link className="brand" href="/organiser">← Organiser studio</Link><Link href={`/organiser/events/${eventId}`}>Event overview</Link></header><section className="dashboard-content"><div className="eyebrow">EVENT CHECK-IN</div><h1>{event.title}</h1><p className="scanner-event-date">{new Date(event.starts_at).toLocaleString("en-NG",{dateStyle:"full",timeStyle:"short",timeZone:"Africa/Lagos"})}</p><TicketScanner eventId={event.id}/></section></main>;
}
