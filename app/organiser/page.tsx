import Link from "next/link";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function OrganiserDashboard(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:organiser}=await supabase.from("organizers").select("id,display_name,verification_status,slug").eq("owner_id",user.id).maybeSingle();if(!organiser)redirect("/organiser/start");
 const [eventList,totalCount,publishedCount,draftCount,eventIdsResult]=await Promise.all([
  supabase.from("events").select("id,title,status,starts_at").eq("organizer_id",organiser.id).order("created_at",{ascending:false}).limit(10),
  supabase.from("events").select("id",{count:"exact",head:true}).eq("organizer_id",organiser.id),
  supabase.from("events").select("id",{count:"exact",head:true}).eq("organizer_id",organiser.id).eq("status","published"),
  supabase.from("events").select("id",{count:"exact",head:true}).eq("organizer_id",organiser.id).eq("status","draft"),
  supabase.from("events").select("id").eq("organizer_id",organiser.id)
 ]);
 const rows=eventList.data||[];const counts={total:totalCount.count||0,published:publishedCount.count||0,drafts:draftCount.count||0};
 const eventIds=(eventIdsResult.data||[]).map(row=>row.id);
 type OrderMetric={status:string;organizer_net:number;platform_fee:number};
 let orderRows:OrderMetric[]=[];let ticketRows:{quantity_sold:number}[]=[];let pendingBalance=0;
 if(eventIds.length){
  const [orders,ticketTypes,balanceResult]=await Promise.all([
   supabase.from("orders").select("status,organizer_net,platform_fee").in("event_id",eventIds),
   supabase.from("ticket_types").select("quantity_sold").in("event_id",eventIds),
   supabase.from("organizer_balances").select("available_amount,pending_amount,lifetime_earnings").eq("organizer_id",organiser.id).maybeSingle()
  ]);
  orderRows=(orders.data||[]) as OrderMetric[];
  ticketRows=ticketTypes.data||[];
  pendingBalance=Number(balanceResult.data?.pending_amount||0);
 }
 const paidOrders=orderRows.filter(order=>order.status==="paid");
 const ticketsSold=ticketRows.reduce((sum,ticket)=>sum+ticket.quantity_sold,0);
 const netEarnings=paidOrders.reduce((sum,order)=>sum+Number(order.organizer_net||0),0);
 return <main className="organiser-dashboard"><header><Link className="brand" href="/"><span className="brand-mark"><i/><i/><i/><i/><i/></span> SONORA<span className="brand-dot">.</span></Link><div><span className="dashboard-name">{organiser.display_name}</span><Link href="/account">Account</Link></div></header><section className="dashboard-content"><div className="eyebrow">ORGANISER STUDIO</div><h1>Your events.<br/><em>Your community.</em></h1><div className="verification-banner"><span>PROFILE STATUS</span><strong>{organiser.verification_status.replace("_"," ")}</strong><p>{organiser.verification_status==="verified"?"Your organiser profile is verified.":"Your profile is awaiting review. You can prepare event drafts while verification is pending."}</p></div><div className="dashboard-stats"><div><small>TOTAL EVENTS</small><strong>{counts.total}</strong></div><div><small>PUBLISHED</small><strong>{counts.published}</strong></div><div><small>DRAFTS</small><strong>{counts.drafts}</strong></div><div><small>TICKETS SOLD</small><strong>{ticketsSold.toLocaleString("en-NG")}</strong></div><div><small>ORGANISER NET EARNINGS</small><strong>₦{(netEarnings/100).toLocaleString("en-NG",{maximumFractionDigits:0})}</strong></div><div><small>PENDING SETTLEMENT</small><strong>₦{(pendingBalance/100).toLocaleString("en-NG",{maximumFractionDigits:0})}</strong></div></div><div className="dashboard-section-heading"><div><h2>Your events</h2><p>Manage the experiences you&apos;re creating.</p></div><div className="organiser-dashboard-actions"><Link className="outline-button" href="/organiser/analytics">Analytics ↗</Link><Link className="outline-button" href="/organiser/payouts">Payout centre ↗</Link><Link className="button" href="/organiser/events/new">Create an event ↗</Link></div></div>{rows.length?<div className="dashboard-event-list">{rows.map(event=><Link href={`/organiser/events/${event.id}`} key={event.id}><span><strong>{event.title}</strong><small>{new Date(event.starts_at).toLocaleDateString("en-NG",{dateStyle:"medium"})}</small></span><b>{event.status.replace("_"," ")}</b> ↗</Link>)}</div>:<div className="dashboard-empty"><strong>Your first event starts here.</strong><p>Create a draft, add ticket categories and preview the event page before publishing.</p><Link href="/organiser/events/new">Create your first event ↗</Link></div>}</section></main>;
}