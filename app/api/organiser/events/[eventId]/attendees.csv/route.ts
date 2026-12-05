import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
function csv(value:unknown){
 let text=String(value??"");
 if(/^[=+@\-\t\r]/.test(text))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
export async function GET(_request:Request,{params}:{params:Promise<{eventId:string}>}){
 const {eventId}=await params;const supabase=await createClient();
 const {data:{user}}=await supabase.auth.getUser();if(!user)return NextResponse.json({error:"Sign in required."},{status:401});
 const {data:event}=await supabase.from("events").select("id,title,organizers!inner(owner_id)").eq("id",eventId).maybeSingle();const organizer=Array.isArray(event?.organizers)?event.organizers[0]:event?.organizers;if(!event||organizer?.owner_id!==user.id)return NextResponse.json({error:"Event not found."},{status:404});
 const {data:tickets,error}=await supabase.from("tickets").select("public_id,attendee_name,attendee_email,status,issued_at,ticket_types(name),orders(order_number)").eq("event_id",eventId).order("issued_at",{ascending:false}).limit(10000);
 if(error)return NextResponse.json({error:"Unable to export attendee records."},{status:500});
 const lines=[["Ticket ID","Attendee name","Attendee email","Ticket type","Status","Order number","Issued at"].map(csv).join(",")];
 for(const ticket of tickets||[]){
  const tier=Array.isArray(ticket.ticket_types)?ticket.ticket_types[0]:ticket.ticket_types;
  const order=Array.isArray(ticket.orders)?ticket.orders[0]:ticket.orders;
  lines.push([ticket.public_id,ticket.attendee_name,ticket.attendee_email,tier?.name,ticket.status,order?.order_number,ticket.issued_at].map(csv).join(","));
 }
 const body="\uFEFF"+lines.join("\r\n");
 return new NextResponse(body,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="${eventId}-attendees.csv"`,"Cache-Control":"private, no-store"}});
}
