"use client";
import { useMemo,useState } from "react";
import { Minus,Plus,ShieldCheck } from "lucide-react";

type Tier={id:string;name:string;description:string|null;unit_amount:number;currency:string;quantity_total:number;quantity_sold:number;quantity_reserved:number;min_per_order:number;max_per_order:number;sales_start_at:string|null;sales_end_at:string|null};
type Quote={authorizationUrl:string;reference:string;subtotal:number;discount:number;platformFee:number;amount:number;currency:string};
function money(amount:number,currency="NGN"){return new Intl.NumberFormat("en-NG",{style:"currency",currency,maximumFractionDigits:0}).format(amount/100);}
export default function TicketCheckout({eventSlug,tickets}:{eventSlug:string;tickets:Tier[]}){
 const [quantities,setQuantities]=useState<Record<string,number>>({});
 const [name,setName]=useState("");const [email,setEmail]=useState("");const [phone,setPhone]=useState("");const [promoCode,setPromoCode]=useState("");
 const [loading,setLoading]=useState(false);const [error,setError]=useState("");const [quote,setQuote]=useState<Quote|null>(null);
 const selected=useMemo(()=>tickets.filter(t=>(quantities[t.id]||0)>0),[tickets,quantities]);
 const count=selected.reduce((sum,t)=>sum+(quantities[t.id]||0),0);
 const subtotal=selected.reduce((sum,t)=>sum+t.unit_amount*(quantities[t.id]||0),0);
 function change(ticket:Tier,delta:number){setQuote(null);setQuantities(current=>{const currentQty=current[ticket.id]||0;const next=delta>0?(currentQty===0?ticket.min_per_order:currentQty+1):(currentQty<=ticket.min_per_order?0:currentQty-1);return {...current,[ticket.id]:Math.max(0,Math.min(ticket.max_per_order,ticket.quantity_total-ticket.quantity_sold-ticket.quantity_reserved,next))};});}
 async function reserve(){
  setError("");setLoading(true);
  try{
   const response=await fetch("/api/payments/initialize",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({eventSlug,buyerName:name,buyerEmail:email,buyerPhone:phone||undefined,promoCode:promoCode.trim()||undefined,items:selected.map(t=>({ticketTypeId:t.id,quantity:quantities[t.id]}))})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to reserve tickets.");
   if(data.free){window.location.assign("/checkout/success?order="+encodeURIComponent(data.orderId));return;}
   setQuote(data as Quote);
  }catch(e){setError(e instanceof Error?e.message:"Checkout could not be started.");}
  finally{setLoading(false);}
 }
 return <section className="ticket-panel" id="tickets"><div className="eyebrow">MAKE IT YOUR NIGHT</div><h2>Choose your ticket.</h2>
  {tickets.length?tickets.map(ticket=>{const remaining=Math.max(0,ticket.quantity_total-ticket.quantity_sold-ticket.quantity_reserved);const opens=!!ticket.sales_start_at&&new Date(ticket.sales_start_at)>new Date();const closed=!!ticket.sales_end_at&&new Date(ticket.sales_end_at)<=new Date();const unavailable=remaining<ticket.min_per_order||opens||closed;const qty=quantities[ticket.id]||0;return <div className="checkout-ticket-tier" key={ticket.id}><div className="checkout-tier-copy"><strong>{ticket.name}</strong><small>{ticket.description||remaining+" available"}</small><b>{money(ticket.unit_amount,ticket.currency)}</b></div><div className="checkout-quantity"><button type="button" aria-label={"Remove "+ticket.name} onClick={()=>change(ticket,-1)} disabled={qty===0}><Minus size={13}/></button><span>{qty}</span><button type="button" aria-label={"Add "+ticket.name} onClick={()=>change(ticket,1)} disabled={unavailable||qty>=ticket.max_per_order||qty>=remaining}><Plus size={13}/></button></div><small className="checkout-ticket-state">{remaining===0?"SOLD OUT":opens?"SALES NOT OPEN":closed?"SALES CLOSED":remaining+" remaining"}</small></div>}) : <p className="ticket-empty">Ticket categories will be announced by the organiser.</p>}
  <div className="checkout-subtotal"><span>{count} {count===1?"ticket":"tickets"} selected</span><strong>{money(subtotal)}</strong></div>
  {count>0&&<form className="checkout-buyer" onSubmit={e=>{e.preventDefault();void reserve();}}><label>Your name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={100} placeholder="Full name"/></label><label>Email for your tickets<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="you@example.com"/></label><label>Phone number <span>Optional</span><input value={phone} onChange={e=>setPhone(e.target.value)} maxLength={30} placeholder="+234..."/></label><label>Promo code <span>Optional</span><input value={promoCode} onChange={e=>{setPromoCode(e.target.value.toUpperCase());setQuote(null);}} maxLength={40} placeholder="Enter promo code"/></label><button className="button checkout-reserve" type="submit" disabled={loading}>{loading?"Reserving tickets…":"Reserve & review payment ↗"}</button></form>}
  {error&&<p className="checkout-error" role="alert">{error}</p>}
  {quote&&<div className="checkout-quote"><strong>Order reserved for 15 minutes</strong><div><span>Ticket subtotal</span><b>{money(quote.subtotal,quote.currency)}</b></div>{quote.discount>0&&<div className="checkout-discount"><span>Promo discount</span><b>−{money(quote.discount,quote.currency)}</b></div>}{quote.platformFee>0&&<div><span>Platform fee</span><b>{money(quote.platformFee,quote.currency)}</b></div>}<div className="checkout-total"><span>Total to pay</span><strong>{money(quote.amount,quote.currency)}</strong></div><button type="button" className="button checkout-pay" onClick={()=>{window.location.assign(quote.authorizationUrl);}}>Continue to secure Paystack checkout ↗</button><small>Reference: {quote.reference}</small></div>}
  <p className="ticket-note"><ShieldCheck size={14}/> Secure payment is verified by the server before tickets are issued. Each issued ticket receives its own unique QR code.</p>
 </section>;
}
