"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { createEventAction } from "@/app/organiser/events/actions";

type Category={id:string;name:string};
type Tier={key:number;name:string;description:string;price:string;quantity:string;max:string};
export default function EventCreateForm({categories}:{categories:Category[]}){
 const [format,setFormat]=useState("physical");
 const [tiers,setTiers]=useState<Tier[]>([{key:1,name:"General Admission",description:"",price:"",quantity:"100",max:"5"}]);
 function addTier(){if(tiers.length<12)setTiers(current=>[...current,{key:Date.now(),name:"",description:"",price:"",quantity:"50",max:"5"}]);}
 function update(key:number,field:keyof Omit<Tier,"key">,value:string){setTiers(current=>current.map(t=>t.key===key?{...t,[field]:value}:t));}
 function remove(key:number){if(tiers.length>1)setTiers(current=>current.filter(t=>t.key!==key));}
 return <form action={createEventAction} className="event-create-form">
  <section className="event-form-section"><div className="event-form-section-head"><span>01</span><div><h2>Tell us about your event</h2><p>Start with the details attendees need to know.</p></div></div>
   <label>Event name<input name="title" required minLength={5} maxLength={140} placeholder="Give your event a memorable name"/></label>
   <label>Short introduction <span>Optional</span><input name="summary" maxLength={240} placeholder="A one-line description for your event page"/></label>
   <label>Full event description<textarea name="description" required minLength={20} maxLength={12000} rows={6} placeholder="What can attendees expect? Include highlights, speakers, performers or activities."/></label>
   <label>Event banner <span>Optional · JPG, PNG or WebP · up to 5 MB</span><input name="banner" type="file" accept="image/jpeg,image/png,image/webp"/></label>
   <div className="event-form-two"><label>Category<select name="categoryId" defaultValue=""><option value="">Choose a category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Event format<select name="format" value={format} onChange={e=>setFormat(e.target.value)}><option value="physical">In person</option><option value="virtual">Virtual</option><option value="hybrid">Hybrid</option></select></label></div>
  </section>
  <section className="event-form-section"><div className="event-form-section-head"><span>02</span><div><h2>Date, time and location</h2><p>Times are currently entered in West Africa Time (Lagos).</p></div></div>
   <div className="event-form-two"><label>Starts at<input name="startsAt" type="datetime-local" required/></label><label>Ends at<input name="endsAt" type="datetime-local" required/></label></div>
   {format!=="virtual"&&<><label>Venue name<input name="venueName" required placeholder="e.g. Landmark Event Centre"/></label><label>Street address<input name="address" placeholder="Street and area"/></label><div className="event-form-two"><label>City<input name="city" placeholder="Lagos"/></label><label>Country<input name="country" defaultValue="Nigeria" required/></label></div></>}
   {format!=="physical"&&<label>Online event link<input name="onlineUrl" type="url" required placeholder="https://..."/></label>}
  </section>
  <section className="event-form-section"><div className="event-form-section-head"><span>03</span><div><h2>Set up your tickets</h2><p>Create one or more ticket types. Prices are entered in naira.</p></div></div>
   {tiers.map((tier,index)=><div className="ticket-tier-editor" key={tier.key}><div className="ticket-tier-editor-head"><strong>Ticket category {index+1}</strong>{tiers.length>1&&<button type="button" onClick={()=>remove(tier.key)} aria-label="Remove ticket category"><Trash2 size={15}/></button>}</div><label>Ticket name<input name="ticketName" value={tier.name} onChange={e=>update(tier.key,"name",e.target.value)} required minLength={2} maxLength={80} placeholder="e.g. Regular, VIP, Early Bird"/></label><label>Description <span>Optional</span><input name="ticketDescription" value={tier.description} onChange={e=>update(tier.key,"description",e.target.value)} maxLength={300} placeholder="What does this ticket include?"/></label><div className="event-form-three"><label>Price (₦)<input name="ticketPrice" type="number" min="0" step="0.01" value={tier.price} onChange={e=>update(tier.key,"price",e.target.value)} required placeholder="0 for free"/></label><label>Quantity<input name="ticketQuantity" type="number" min="1" max="100000" value={tier.quantity} onChange={e=>update(tier.key,"quantity",e.target.value)} required/></label><label>Max per order<input name="ticketMax" type="number" min="1" max="20" value={tier.max} onChange={e=>update(tier.key,"max",e.target.value)} required/></label></div></div>)}
   <button type="button" className="add-ticket-tier" onClick={addTier} disabled={tiers.length>=12}><Plus size={15}/> Add another ticket type</button>
  </section>
  <section className="event-form-section"><div className="event-form-section-head"><span>04</span><div><h2>Choose your ticket look</h2><p>Every attendee receives a personalised digital pass with a secure QR code.</p></div></div>
   <label>Ticket design<select name="ticketDesign" defaultValue="minimal-premium"><option value="minimal-premium">Minimal premium</option><option value="concert-style">Concert style</option><option value="corporate-event">Corporate event</option><option value="festival-style">Festival style</option><option value="elegant-vip">Elegant VIP</option><option value="modern-gradient">Modern gradient</option><option value="luxury-black-gold">Luxury black & gold</option><option value="colourful-celebration">Colourful celebration</option></select></label>
   <label className="event-auto-design"><input name="ticketDesignAuto" type="checkbox"/> Automatically assign a different ticket design to each attendee</label>
  </section>
  <section className="event-form-submit"><div><strong>Save as draft</strong><p>Your event won&apos;t be visible to the public until it is reviewed and published.</p></div><button className="button" type="submit">Create event draft ↗</button></section>
 </form>;
}
