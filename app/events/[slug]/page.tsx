import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Clock3, MapPin, Ticket } from "lucide-react";
import { createClient } from "@/lib/supabase/server";

type EventRecord={
 id:string;title:string;slug:string;summary:string|null;description:string|null;starts_at:string;ends_at:string;
 timezone:string;venue_name:string|null;address:string|null;city:string|null;country:string;format:string;
 banner_url:string|null;entry_instructions:string|null;
 event_categories:{name:string}|null;
 organizers:{display_name:string;slug:string;logo_url:string|null}|null;
 ticket_types:{id:string;name:string;description:string|null;unit_amount:number;currency:string;quantity_total:number;quantity_sold:number;quantity_reserved:number;sales_start_at:string|null;sales_end_at:string|null;is_visible:boolean}[];
};
export default async function EventPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params;let event:EventRecord|null=null;
 try{
  const supabase=await createClient();
  const {data}=await supabase.from("events").select("id,title,slug,summary,description,starts_at,ends_at,timezone,venue_name,address,city,country,format,banner_url,entry_instructions,event_categories(name),organizers(display_name,slug,logo_url),ticket_types(id,name,description,unit_amount,currency,quantity_total,quantity_sold,quantity_reserved,sales_start_at,sales_end_at,is_visible)").eq("slug",slug).eq("status","published").eq("visibility","public").maybeSingle();
  event=data as unknown as EventRecord|null;
 }catch{notFound();}
 if(!event)notFound();
 const start=new Date(event.starts_at),end=new Date(event.ends_at);
 const dateLabel=start.toLocaleDateString("en-NG",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:event.timezone});
 const startTime=start.toLocaleTimeString("en-NG",{hour:"numeric",minute:"2-digit",timeZone:event.timezone});
 const endTime=end.toLocaleTimeString("en-NG",{hour:"numeric",minute:"2-digit",timeZone:event.timezone});
 const location=[event.venue_name,event.address,event.city,event.country].filter(Boolean).join(", ");
 const tickets=(event.ticket_types||[]).filter(ticket=>ticket.is_visible);
 return <main className="event-detail-page"><header className="event-detail-nav"><Link className="brand" href="/"><span className="brand-mark"><i/><i/><i/><i/><i/></span> SONORA<span className="brand-dot">.</span></Link><Link href="/#events" className="back-events">← Discover events</Link></header>
 <section className="event-detail-hero"><div className="event-detail-cover" style={{backgroundImage:event.banner_url?`linear-gradient(0deg,#09090df0 0%,#09090d20 75%),url("${event.banner_url}")`:"linear-gradient(130deg,#241535,#62419b 55%,#100d18)"}}><div className="event-detail-cover-inner"><span className="event-detail-category">{event.event_categories?.name||"SONORA EVENT"}</span><h1>{event.title}</h1><p>{event.summary||"An experience worth showing up for."}</p></div></div>
 <div className="event-detail-grid"><div className="event-detail-main"><div className="event-facts"><div><CalendarDays/><span><small>DATE</small><strong>{dateLabel}</strong></span></div><div><Clock3/><span><small>TIME</small><strong>{startTime} – {endTime}</strong></span></div><div><MapPin/><span><small>LOCATION</small><strong>{location|| (event.format==="virtual"?"Online event":"Venue to be announced")}</strong></span></div></div>
 <section className="event-description"><div className="eyebrow">THE EXPERIENCE</div><h2>About this event</h2><div className="event-description-copy">{(event.description||event.summary||"Event details will be announced by the organiser.").split("\n").map((line,index)=><p key={index}>{line}</p>)}</div>{event.entry_instructions&&<div className="entry-instructions"><strong>Entry information</strong><p>{event.entry_instructions}</p></div>}</section>
 <section className="event-organiser"><div className="organiser-avatar">{event.organizers?.logo_url?<img src={event.organizers.logo_url} alt=""/>:"S"}</div><div><small>EVENT ORGANISER</small><strong>{event.organizers?.display_name||"Event organiser"}</strong></div></section></div>
 <aside className="ticket-panel"><div className="eyebrow">MAKE IT YOUR NIGHT</div><h2>Choose your ticket.</h2>{tickets.length?tickets.map(ticket=>{const remaining=Math.max(0,ticket.quantity_total-ticket.quantity_sold-ticket.quantity_reserved);const opens=!!ticket.sales_start_at&&new Date(ticket.sales_start_at)>new Date();const closed=!!ticket.sales_end_at&&new Date(ticket.sales_end_at)<=new Date();return <div className="ticket-tier" key={ticket.id}><div><strong>{ticket.name}</strong><small>{ticket.description|| (remaining?remaining+" available":"Sold out")}</small></div><b>{ticket.unit_amount===0?"Free":new Intl.NumberFormat("en-NG",{style:"currency",currency:ticket.currency,maximumFractionDigits:0}).format(ticket.unit_amount/100)}</b><span className="ticket-tier-state">{remaining===0?"SOLD OUT":opens?"COMING SOON":closed?"SALES CLOSED":"CHECKOUT NOT YET OPEN"}</span></div>}) : <p className="ticket-empty">Ticket categories will be announced by the organiser.</p>}<p className="ticket-note">Checkout is being connected to verified inventory and payment services. No payment is taken on this page.</p><Link className="button ticket-back" href="/#events"><Ticket size={16}/> Explore more events</Link></aside></div></section><footer className="event-detail-footer">© 2026 SONORA · FOR THE MOMENTS THAT MOVE YOU</footer></main>;
}