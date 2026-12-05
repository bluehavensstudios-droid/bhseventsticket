import Link from "next/link";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EventCreateForm from "@/app/organiser/events/EventCreateForm";

export const dynamic = "force-dynamic";
export default async function NewEventPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:organizer}=await supabase.from("organizers").select("id,display_name").eq("owner_id",user.id).maybeSingle();if(!organizer)redirect("/organiser/start");
 const {data:categories}=await supabase.from("event_categories").select("id,name").eq("is_active",true).order("sort_order");
 return <main className="event-create-page"><header><Link className="brand" href="/organiser">← Organiser studio</Link><span>NEW EVENT</span></header><section className="event-create-intro"><div className="eyebrow">MAKE SOMETHING HAPPEN</div><h1>Build your<br/><em>next experience.</em></h1><p>Creating as {organizer.display_name}. Your event will be saved as a private draft so you can review it before publishing.</p></section><div className="event-create-content">{params.error&&<div className="auth-alert" role="alert">{params.error==="banner"?"Banner must be a JPG, PNG or WebP image no larger than 5 MB.":params.error==="date"?"Check that the event ends after it starts.":params.error==="tickets"?"Add at least one valid ticket category.":"Please review the event details and try again."}</div>}<EventCreateForm categories={categories||[]}/></div></main>;
}
