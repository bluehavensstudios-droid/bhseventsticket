import Link from "next/link";

export const dynamic = "force-dynamic";
import { redirect,notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import TicketScanner from "./TicketScanner";
export default async function CheckInPage({params}:{params:Promise<{eventId:string}>}){
 const {eventId}=await params;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:event}=await supabase.from("events").select("id,title,starts_at").eq("id",eventId).maybeSingle();if(!event)notFound();
 return <main className="organiser-dashboard"><header><Link className="brand" href="/organiser">← Organiser studio</Link><Link href={`/organiser/events/${eventId}`}>Event overview</Link></header><section className="dashboard-content"><div className="eyebrow">EVENT CHECK-IN</div><h1>{event.title}</h1><p className="scanner-event-date">{new Date(event.starts_at).toLocaleString("en-NG",{dateStyle:"full",timeStyle:"short",timeZone:"Africa/Lagos"})}</p><TicketScanner eventId={event.id}/></section></main>;
}
