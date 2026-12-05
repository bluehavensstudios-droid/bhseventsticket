"use server";
import { randomUUID } from "crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const eventSchema=z.object({
 title:z.string().trim().min(5).max(140),
 summary:z.string().trim().max(240).optional(),
 description:z.string().trim().min(20).max(12000),
 categoryId:z.string().uuid().optional(),
 format:z.enum(["physical","virtual","hybrid"]),
 ticketDesign:z.enum(["minimal-premium","concert-style","corporate-event","festival-style","elegant-vip","modern-gradient","luxury-black-gold","colourful-celebration"]),
 ticketDesignAuto:z.boolean(),
 startsAt:z.string().min(1),
 endsAt:z.string().min(1),
 venueName:z.string().trim().max(160).optional(),
 address:z.string().trim().max(240).optional(),
 city:z.string().trim().max(100).optional(),
 country:z.string().trim().min(2).max(80).default("Nigeria"),
 onlineUrl:z.string().url().optional().or(z.literal("")),
 contactEmail:z.string().email().optional().or(z.literal("")),
});
const ticketSchema=z.object({
 name:z.string().trim().min(2).max(80),
 description:z.string().trim().max(300).optional(),
 price:z.string().regex(/^\d+(?:\.\d{1,2})?$/,"Enter a valid price"),
 quantity:z.string().regex(/^\d+$/).transform(Number).refine(n=>n>0&&n<=100000),
 maxPerOrder:z.string().regex(/^\d+$/).transform(Number).refine(n=>n>=1&&n<=20),
});
function toKobo(value:string){const [whole,fraction=""]=value.split(".");return Number(whole)*100+Number((fraction+"00").slice(0,2));}
function toLagosIso(value:string){if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value))throw new Error("Invalid date");return new Date(value+":00+01:00").toISOString();}
function slugify(value:string){return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"event";}

export async function createEventAction(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();
 if(!user)redirect("/auth/sign-in");
 const {data:organizer}=await supabase.from("organizers").select("id,verification_status").eq("owner_id",user.id).maybeSingle();
 if(!organizer)redirect("/organiser/start");
 const parsed=eventSchema.safeParse({
  title:formData.get("title"),summary:formData.get("summary")||undefined,description:formData.get("description"),
  categoryId:formData.get("categoryId")||undefined,format:formData.get("format"),ticketDesign:formData.get("ticketDesign")||"minimal-premium",ticketDesignAuto:formData.get("ticketDesignAuto")==="on",startsAt:formData.get("startsAt"),
  endsAt:formData.get("endsAt"),venueName:formData.get("venueName")||undefined,address:formData.get("address")||undefined,
  city:formData.get("city")||undefined,country:formData.get("country")||"Nigeria",onlineUrl:formData.get("onlineUrl")||"",
  contactEmail:formData.get("contactEmail")||"",
 });
 if(!parsed.success)redirect("/organiser/events/new?error=event");
 if(parsed.data.format!=="virtual"&&!parsed.data.venueName)redirect("/organiser/events/new?error=venue");
 if(parsed.data.format!=="physical"&&!parsed.data.onlineUrl)redirect("/organiser/events/new?error=url");
 const names=formData.getAll("ticketName"),descriptions=formData.getAll("ticketDescription"),prices=formData.getAll("ticketPrice"),quantities=formData.getAll("ticketQuantity"),limits=formData.getAll("ticketMax");
 if(names.length<1||names.length>12)redirect("/organiser/events/new?error=tickets");
 const tickets=[];
 for(let i=0;i<names.length;i++){
  const item=ticketSchema.safeParse({name:names[i],description:descriptions[i]||undefined,price:prices[i],quantity:quantities[i],maxPerOrder:limits[i]});
  if(!item.success)redirect("/organiser/events/new?error=tickets");
  tickets.push({name:item.data.name,description:item.data.description||"",unit_amount:toKobo(item.data.price),quantity_total:item.data.quantity,min_per_order:1,max_per_order:item.data.maxPerOrder});
 }
 let startsAt:string,endsAt:string;
 try{startsAt=toLagosIso(parsed.data.startsAt);endsAt=toLagosIso(parsed.data.endsAt);}catch{redirect("/organiser/events/new?error=date");}
 if(new Date(endsAt)<=new Date(startsAt))redirect("/organiser/events/new?error=date");
 const banner=formData.get("banner");
 if(banner instanceof File&&banner.size>0){
  if(banner.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(banner.type))redirect("/organiser/events/new?error=banner");
 }
 const slug=slugify(parsed.data.title)+"-"+randomUUID().slice(0,8);
 const {data:eventId,error}=await supabase.rpc("create_event_with_tickets",{
  event_input:{
   organizer_id:organizer.id,category_id:parsed.data.categoryId||"",title:parsed.data.title,slug,
   summary:parsed.data.summary||"",description:parsed.data.description,format:parsed.data.format,
   starts_at:startsAt,ends_at:endsAt,timezone:"Africa/Lagos",venue_name:parsed.data.venueName||"",
   address:parsed.data.address||"",city:parsed.data.city||"",country:parsed.data.country,
   online_url:parsed.data.onlineUrl||"",contact_email:parsed.data.contactEmail||""
  },ticket_input:tickets
 });
 if(error||!eventId)redirect("/organiser/events/new?error=save");
 await supabase.from("events").update({ticket_design:parsed.data.ticketDesign,ticket_design_auto:parsed.data.ticketDesignAuto}).eq("id",eventId);
 if(banner instanceof File&&banner.size>0){
  const extension=banner.type==="image/png"?"png":banner.type==="image/webp"?"webp":"jpg";
  const path=organizer.id+"/"+eventId+"/"+randomUUID()+"."+extension;
  const {error:uploadError}=await supabase.storage.from("event-media").upload(path,banner,{contentType:banner.type,upsert:false});
  if(!uploadError){const {data:publicUrl}=supabase.storage.from("event-media").getPublicUrl(path);await supabase.from("events").update({banner_url:publicUrl.publicUrl}).eq("id",eventId);}
 }
 redirect("/organiser?created=1");
}
