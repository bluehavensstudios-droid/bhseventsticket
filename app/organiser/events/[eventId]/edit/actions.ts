"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const eventSchema=z.object({
 eventId:z.string().uuid(),title:z.string().trim().min(5).max(120),summary:z.string().trim().max(240).optional(),
 description:z.string().trim().min(20).max(12000),categoryId:z.string().uuid().optional(),
 format:z.enum(["physical","virtual","hybrid"]),ticketDesign:z.enum(["minimal-premium","concert-style","corporate-event","festival-style","elegant-vip","modern-gradient","luxury-black-gold","colourful-celebration"]),ticketDesignAuto:z.boolean(),startsAt:z.string().min(1),endsAt:z.string().min(1),
 venueName:z.string().max(160).optional(),address:z.string().max(240).optional(),city:z.string().max(100).optional(),
 country:z.string().min(2).max(80),onlineUrl:z.string().url().optional().or(z.literal(""))
});
function lagosIso(value:string){const parsed=new Date(value+":00+01:00");return Number.isNaN(parsed.getTime())?null:parsed.toISOString();}
function kobo(value:string){const [whole,fraction=""]=value.split(".");return Number(whole)*100+Number((fraction+"00").slice(0,2));}
async function getEditableEvent(eventId:string,userId:string){
 const supabase=await createClient();
 const {data:event}=await supabase.from("events").select("id,status,organizers!inner(owner_id)").eq("id",eventId).maybeSingle();
 const organizer=Array.isArray(event?.organizers)?event.organizers[0]:event?.organizers;
 if(!event||organizer?.owner_id!==userId||!["draft","rejected"].includes(event.status))return null;
 return {supabase,event};
}
export async function updateEventDetailsAction(formData:FormData){
 const eventId=String(formData.get("eventId")||"");
 const parsed=eventSchema.safeParse({
  eventId,title:formData.get("title"),summary:String(formData.get("summary")||"")||undefined,
  description:formData.get("description"),categoryId:String(formData.get("categoryId")||"")||undefined,
  format:formData.get("format"),ticketDesign:formData.get("ticketDesign")||"minimal-premium",ticketDesignAuto:formData.get("ticketDesignAuto")==="on",startsAt:formData.get("startsAt"),endsAt:formData.get("endsAt"),
  venueName:String(formData.get("venueName")||""),address:String(formData.get("address")||""),
  city:String(formData.get("city")||""),country:String(formData.get("country")||"Nigeria"),
  onlineUrl:String(formData.get("onlineUrl")||"")
 });
 if(!parsed.success)redirect("/organiser/events/"+eventId+"/edit?error=details");
 const startsAt=lagosIso(parsed.data.startsAt),endsAt=lagosIso(parsed.data.endsAt);
 if(!startsAt||!endsAt||new Date(endsAt)<=new Date(startsAt)||new Date(startsAt)<=new Date())redirect("/organiser/events/"+eventId+"/edit?error=date");
 if(parsed.data.format!=="virtual"&&(!parsed.data.venueName||!parsed.data.city))redirect("/organiser/events/"+eventId+"/edit?error=venue");
 if(parsed.data.format!=="physical"&&!parsed.data.onlineUrl)redirect("/organiser/events/"+eventId+"/edit?error=url");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const editable=await getEditableEvent(eventId,user.id);if(!editable)redirect("/organiser/events/"+eventId);
 const {error}=await editable.supabase.from("events").update({
  title:parsed.data.title,summary:parsed.data.summary||null,description:parsed.data.description,
  category_id:parsed.data.categoryId||null,format:parsed.data.format,starts_at:startsAt,ends_at:endsAt,
  venue_name:parsed.data.venueName||null,address:parsed.data.address||null,city:parsed.data.city||null,
  country:parsed.data.country,online_url:parsed.data.onlineUrl||null,ticket_design:parsed.data.ticketDesign,ticket_design_auto:parsed.data.ticketDesignAuto,status:"draft",moderation_note:null
 }).eq("id",eventId);
 if(error)redirect("/organiser/events/"+eventId+"/edit?error=save");
 redirect("/organiser/events/"+eventId+"?updated=1");
}
export async function updateTicketTypeAction(formData:FormData){
 const eventId=String(formData.get("eventId")||""),ticketId=String(formData.get("ticketId")||"");
 const name=String(formData.get("name")||"").trim(),description=String(formData.get("description")||"").trim();
 const price=String(formData.get("price")||""),quantity=Number(formData.get("quantityTotal"));
 const min=Number(formData.get("minPerOrder")),max=Number(formData.get("maxPerOrder"));
 if(name.length<2||name.length>80||!/^\d+(?:\.\d{1,2})?$/.test(price)||!Number.isSafeInteger(kobo(price))||kobo(price)<0||kobo(price)>100000000000||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000||!Number.isInteger(min)||!Number.isInteger(max)||min<1||max<min||max>100)redirect("/organiser/events/"+eventId+"/edit?error=ticket");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const editable=await getEditableEvent(eventId,user.id);if(!editable)redirect("/organiser/events/"+eventId);
 const {data:current}=await supabase.from("ticket_types").select("quantity_sold,quantity_reserved").eq("id",ticketId).eq("event_id",eventId).maybeSingle();
 if(!current||quantity<current.quantity_sold+current.quantity_reserved)redirect("/organiser/events/"+eventId+"/edit?error=capacity");
 const {error}=await supabase.from("ticket_types").update({name,description:description||null,unit_amount:kobo(price),quantity_total:quantity,min_per_order:min,max_per_order:max}).eq("id",ticketId).eq("event_id",eventId);
 if(error)redirect("/organiser/events/"+eventId+"/edit?error=ticket");
 redirect("/organiser/events/"+eventId+"/edit?saved=1");
}
export async function addTicketTypeAction(formData:FormData){
 const eventId=String(formData.get("eventId")||"");const name=String(formData.get("name")||"").trim();const price=String(formData.get("price")||"");
 const quantity=Number(formData.get("quantityTotal")),max=Number(formData.get("maxPerOrder")||"5");
 if(name.length<2||name.length>80||!/^\d+(?:\.\d{1,2})?$/.test(price)||!Number.isSafeInteger(kobo(price))||kobo(price)<0||kobo(price)>100000000000||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000000||!Number.isInteger(max)||max<1||max>100)redirect("/organiser/events/"+eventId+"/edit?error=ticket");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const editable=await getEditableEvent(eventId,user.id);if(!editable)redirect("/organiser/events/"+eventId);
 const {count}=await supabase.from("ticket_types").select("id",{count:"exact",head:true}).eq("event_id",eventId);
 const {error}=await supabase.from("ticket_types").insert({event_id:eventId,name,unit_amount:kobo(price),quantity_total:quantity,min_per_order:1,max_per_order:max,currency:"NGN",sort_order:count||0,is_visible:true});
 if(error)redirect("/organiser/events/"+eventId+"/edit?error=ticket");
 redirect("/organiser/events/"+eventId+"/edit?saved=1");
}
export async function hideTicketTypeAction(formData:FormData){
 const eventId=String(formData.get("eventId")||""),ticketId=String(formData.get("ticketId")||"");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const editable=await getEditableEvent(eventId,user.id);if(!editable)redirect("/organiser/events/"+eventId);
 await supabase.from("ticket_types").update({is_visible:false}).eq("id",ticketId).eq("event_id",eventId);
 redirect("/organiser/events/"+eventId+"/edit?saved=1");
}

export async function showTicketTypeAction(formData:FormData){
 const eventId=String(formData.get("eventId")||""),ticketId=String(formData.get("ticketId")||"");
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const editable=await getEditableEvent(eventId,user.id);if(!editable)redirect("/organiser/events/"+eventId);
 await supabase.from("ticket_types").update({is_visible:true}).eq("id",ticketId).eq("event_id",eventId);
 redirect("/organiser/events/"+eventId+"/edit?saved=1");
}
