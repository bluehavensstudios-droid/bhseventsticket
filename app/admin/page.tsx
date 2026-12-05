import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
export default async function AdminOverview(){
 const supabase=await createClient();
 const [users,organisers,events,published,pending,orders,paid,commissions,payouts]=await Promise.all([
  supabase.from("profiles").select("id",{count:"exact",head:true}),
  supabase.from("organizers").select("id",{count:"exact",head:true}),
  supabase.from("events").select("id",{count:"exact",head:true}),
  supabase.from("events").select("id",{count:"exact",head:true}).eq("status","published"),
  supabase.from("events").select("id",{count:"exact",head:true}).eq("status","pending_review"),
  supabase.from("orders").select("id",{count:"exact",head:true}),
  supabase.from("orders").select("total_amount").eq("status","paid"),
  supabase.from("commission_entries").select("commission_amount,reversed_commission"),
  supabase.from("payouts").select("id",{count:"exact",head:true}).in("status",["requested","under_review","processing"])
 ]);
 const totalRevenue=(paid.data||[]).reduce((sum,row)=>sum+Number(row.total_amount||0),0);
 const platformEarnings=(commissions.data||[]).reduce((sum,row)=>sum+Number(row.commission_amount||0)-Number(row.reversed_commission||0),0);
 const stats=[["REGISTERED USERS",users.count||0],["ORGANISERS",organisers.count||0],["ALL EVENTS",events.count||0],["PUBLISHED EVENTS",published.count||0],["PAID ORDERS",orders.count||0],["PENDING PAYOUTS",payouts.count||0]];
 return <section className="admin-content"><div className="admin-page-heading"><div><div className="eyebrow">PLATFORM OVERVIEW</div><h1>Good evening.</h1><p>Here&apos;s what&apos;s happening across your marketplace.</p></div><Link className="button" href="/admin/events">Review events ↗</Link></div><div className="admin-stats">{stats.map(([label,value])=><div key={label}><small>{label}</small><strong>{Number(value).toLocaleString("en-NG")}</strong></div>)}</div><div className="admin-finance-strip"><div><small>VERIFIED ORDER VALUE</small><strong>₦{(totalRevenue/100).toLocaleString("en-NG",{maximumFractionDigits:0})}</strong></div><div><small>RECORDED PLATFORM COMMISSION</small><strong>₦{(platformEarnings/100).toLocaleString("en-NG",{maximumFractionDigits:0})}</strong></div><div><small>EVENTS AWAITING REVIEW</small><strong>{pending.count||0}</strong></div></div><div className="admin-quick-links"><Link href="/admin/events"><span>01</span><div><strong>Event moderation</strong><small>Approve, reject and feature submitted events.</small></div>↗</Link><Link href="/admin/organisers"><span>02</span><div><strong>Organiser verification</strong><small>Review organiser applications and payout readiness.</small></div>↗</Link><Link href="/admin/commissions"><span>03</span><div><strong>Commission configuration</strong><small>Set default and event-specific platform fees.</small></div>↗</Link></div></section>;
}
