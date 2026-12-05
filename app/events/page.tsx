import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EventDirectory from "./event-directory";
export const revalidate=60;
const PAGE_SIZE=12;
type EventRow={id:string;slug:string;title:string;summary:string|null;starts_at:string;venue_name:string|null;city:string|null;banner_url:string|null;event_categories:{name:string}|null;ticket_types:{unit_amount:number;is_visible:boolean}[]};
export default async function EventsPage({searchParams}:{searchParams:Promise<{page?:string}>}){
 const params=await searchParams;const requested=Math.max(1,Number.parseInt(params.page||"1",10)||1);let events:EventRow[]=[];let categories:string[]=[];let total=0;
 try{
  const supabase=await createClient();const now=new Date().toISOString();const [{data,count},{data:categoryRows}]=await Promise.all([
   supabase.from("events").select("id,slug,title,summary,starts_at,venue_name,city,banner_url,event_categories(name),ticket_types(unit_amount,is_visible)",{count:"exact"}).eq("status","published").eq("visibility","public").gte("starts_at",now).order("starts_at",{ascending:true}).range((requested-1)*PAGE_SIZE,requested*PAGE_SIZE-1),
   supabase.from("event_categories").select("name").eq("is_active",true).order("sort_order")
  ]);
  events=(data||[]) as unknown as EventRow[];categories=(categoryRows||[]).map(row=>row.name);total=count||0;
 }catch{}
 const totalPages=Math.max(1,Math.ceil(total/PAGE_SIZE));const page=Math.min(requested,totalPages);if(page!==requested&&total>0)redirect("/events?page="+page);
 const cards=events.map(event=>({id:event.id,slug:event.slug,title:event.title,summary:event.summary,starts_at:event.starts_at,venue_name:event.venue_name,city:event.city,banner_url:event.banner_url,category:event.event_categories?.name||"Events",prices:(event.ticket_types||[]).filter(ticket=>ticket.is_visible).map(ticket=>ticket.unit_amount)}));
 return <main className="directory-page"><header><Link className="brand" href="/">SONORA<span className="brand-dot">.</span></Link><nav><Link href="/">Home</Link><Link href="/organiser/start">Host an event</Link><Link href="/account">Account</Link></nav></header><section className="directory-hero"><div className="eyebrow">FIND YOUR NEXT GREAT MOMENT</div><h1>What are you<br/><em>feeling?</em></h1><p>Discover live music, festivals, culture and experiences worth showing up for.</p></section><section className="directory-content"><EventDirectory events={cards} categories={categories} totalCount={total}/>{totalPages>1&&<nav className="directory-pagination" aria-label="Event pages">{page>1&&<Link href={`/events?page=${page-1}`}>← Previous</Link>}<span>Page {page} of {totalPages}</span>{page<totalPages&&<Link href={`/events?page=${page+1}`}>Next →</Link>}</nav>}</section><footer>© 2026 SONORA · <Link href="/terms">Terms</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/contact">Contact</Link></footer></main>;
}
