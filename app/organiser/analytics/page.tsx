import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
const money=(value:number)=>"₦"+(value/100).toLocaleString("en-NG",{maximumFractionDigits:0});
export default async function OrganiserAnalyticsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:organiser}=await supabase.from("organizers").select("id,display_name").eq("owner_id",user.id).maybeSingle();if(!organiser)redirect("/organiser/start");
 const {data:events}=await supabase.from("events").select("id,title,status").eq("organizer_id",organiser.id);
 const eventIds=(events||[]).map(e=>e.id);const since=new Date(Date.now()-29*24*60*60*1000).toISOString();
 let orders:{event_id:string;created_at:string;status:string;total_amount:number;platform_fee:number;organizer_net:number}[]=[];
 let tickets:{event_id:string;issued_at:string;status:string}[]=[];
 if(eventIds.length){
  const [orderResult,ticketResult]=await Promise.all([
   supabase.from("orders").select("event_id,created_at,status,total_amount,platform_fee,organizer_net").in("event_id",eventIds).gte("created_at",since).eq("status","paid").order("created_at"),
   supabase.from("tickets").select("event_id,issued_at,status").in("event_id",eventIds).gte("issued_at",since)
  ]);
  orders=(orderResult.data||[]) as typeof orders;tickets=(ticketResult.data||[]) as typeof tickets;
 }
 const dayKey=(value:string)=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
 const days=Array.from({length:30},(_,index)=>{const date=new Date(Date.now()-(29-index)*86400000);return new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos",year:"numeric",month:"2-digit",day:"2-digit"}).format(date);});
 const daily=days.map(day=>{const dayOrders=orders.filter(order=>dayKey(order.created_at)===day);return {day,net:dayOrders.reduce((sum,o)=>sum+Number(o.organizer_net||0),0),sales:dayOrders.length};});
 const maxDaily=Math.max(1,...daily.map(d=>d.net));
 const gross=orders.reduce((s,o)=>s+Number(o.total_amount||0),0);const net=orders.reduce((s,o)=>s+Number(o.organizer_net||0),0);const fees=orders.reduce((s,o)=>s+Number(o.platform_fee||0),0);
 const eventStats=(events||[]).map(event=>{const rows=orders.filter(o=>o.event_id===event.id);return {id:event.id,title:event.title,status:event.status,orders:rows.length,net:rows.reduce((s,o)=>s+Number(o.organizer_net||0),0),tickets:tickets.filter(t=>t.event_id===event.id).length};}).sort((a,b)=>b.net-a.net);
 return <main className="organiser-dashboard"><header><Link className="brand" href="/organiser">← Organiser studio</Link><Link href="/organiser/payouts">Payout centre ↗</Link></header><section className="dashboard-content"><div className="eyebrow">PERFORMANCE · LAST 30 DAYS</div><h1>Your numbers.<br/><em>Your momentum.</em></h1><div className="dashboard-stats analytics-stats"><div><small>GROSS SALES</small><strong>{money(gross)}</strong></div><div><small>ORGANISER NET</small><strong>{money(net)}</strong></div><div><small>PLATFORM FEES</small><strong>{money(fees)}</strong></div><div><small>PAID ORDERS</small><strong>{orders.length}</strong></div><div><small>TICKETS ISSUED</small><strong>{tickets.length}</strong></div><div><small>CHECKED IN</small><strong>{tickets.filter(t=>t.status==="checked_in").length}</strong></div></div><section className="analytics-chart"><div><h2>Daily organiser earnings</h2><p>Net proceeds from paid orders, shown in Lagos time.</p></div><div className="analytics-bars">{daily.map(item=><div className="analytics-bar-col" key={item.day} title={item.day+": "+money(item.net)}><div className="analytics-bar" style={{height:(item.net/maxDaily*100)+"%"}}/><span>{item.day.slice(8)}</span></div>)}</div><div className="analytics-chart-foot"><span>30 days ago</span><span>Today</span></div></section><section className="analytics-events"><h2>Event performance</h2>{eventStats.length?eventStats.map(event=><article key={event.id}><div><strong>{event.title}</strong><small>{event.status.replace("_"," ")} · {event.orders} paid orders · {event.tickets} tickets issued</small></div><b>{money(event.net)}</b></article>):<div className="dashboard-empty">Create an event to start seeing performance data.</div>}</section></section></main>;
}
