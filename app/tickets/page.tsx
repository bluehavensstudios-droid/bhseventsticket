import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptTicketToken } from "@/lib/tickets/token-vault";
import { openTicketWalletAction } from "./actions";
type WalletTicket={public_id:string;status:string;issued_at:string;attendee_name:string;attendee_email:string;qr_token_ciphertext:string|null;qr_token_iv:string|null;qr_token_tag:string|null;events:{title:string;starts_at:string;venue_name:string|null;city:string|null}|{title:string;starts_at:string;venue_name:string|null;city:string|null}[]|null;ticket_types:{name:string}|{name:string}[]|null};
export const dynamic = "force-dynamic";
export default async function TicketWalletPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 const query=await searchParams;
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const select="public_id,status,issued_at,attendee_name,attendee_email,qr_token_ciphertext,qr_token_iv,qr_token_tag,events(title,starts_at,venue_name,city),ticket_types(name)";
 const admin=createAdminClient();
 const [{data:owned},{data:attendeeTickets}]=await Promise.all([
  admin.from("tickets").select(select+",orders!inner(buyer_id)").eq("orders.buyer_id",user.id).order("issued_at",{ascending:false}),
  supabase.from("tickets").select(select).order("issued_at",{ascending:false})
 ]);
 const byId=new Map<string,WalletTicket>();for(const ticket of (attendeeTickets||[]) as unknown as WalletTicket[])byId.set(ticket.public_id,ticket);for(const ticket of (owned||[]) as unknown as WalletTicket[])byId.set(ticket.public_id,ticket);
 const tickets=Array.from(byId.values()).sort((a,b)=>new Date(b.issued_at).getTime()-new Date(a.issued_at).getTime());
 return <main className="ticket-wallet"><header><Link className="brand" href="/">SONORA<span className="brand-dot">.</span></Link><Link href="/account">Account</Link></header><section><div className="eyebrow">YOUR ADMISSION PASSES</div><h1>Your tickets.</h1><p>All your purchased experiences, together in one place.</p>{query.error&&<div className="auth-alert">{query.error==="token_key"?"Ticket token encryption is not configured. Contact the platform administrator.":"We could not restore this ticket link. Please try again or contact support."}</div>}{tickets.length?<div className="wallet-list">{tickets.map(ticket=>{const event=Array.isArray(ticket.events)?ticket.events[0]:ticket.events;const tier=Array.isArray(ticket.ticket_types)?ticket.ticket_types[0]:ticket.ticket_types;const token=decryptTicketToken(ticket);return <article key={ticket.public_id}><div className="wallet-ticket-date">{event?.starts_at?new Date(event.starts_at).toLocaleDateString("en-NG",{day:"2-digit",month:"short",timeZone:"Africa/Lagos"}):"PASS"}</div><div className="wallet-ticket-info"><strong>{event?.title||"Event ticket"}</strong><small>{tier?.name||"Admission"} · {event?.venue_name||event?.city||"Venue details"}</small><small>{ticket.attendee_name} · {ticket.public_id} · {ticket.status.replace("_"," ")}</small></div><span className={ticket.status==="valid"?"wallet-status":"wallet-status wallet-status-muted"}>{ticket.status==="valid"?"READY":ticket.status==="checked_in"?"USED":ticket.status.toUpperCase()}</span>{token&&ticket.status!=="refunded"&&ticket.status!=="void"?<Link className="wallet-open-ticket" href={`/tickets/${ticket.public_id}?token=${encodeURIComponent(token)}`}>Open QR ticket ↗</Link> :ticket.status!=="refunded"&&ticket.status!=="void"?<form action={openTicketWalletAction}><input type="hidden" name="publicId" value={ticket.public_id}/><button className="wallet-open-ticket" type="submit">Restore QR access ↗</button></form>:<span className="wallet-ticket-unavailable">Ticket access is unavailable. <Link href="/contact">Contact support</Link>.</span>}</article>})}</div>:<div className="dashboard-empty"><strong>No tickets yet.</strong><p>Your next unforgettable moment is waiting to be discovered.</p><Link href="/#events">Explore upcoming events ↗</Link></div>}</section></main>;
}
