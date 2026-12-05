import Link from "next/link";

export const dynamic = "force-dynamic";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { markAllNotificationsReadAction,markNotificationReadAction } from "./actions";
export default async function NotificationsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:notifications}=await supabase.from("notifications").select("id,type,title,body,action_url,read_at,created_at").order("created_at",{ascending:false}).limit(100);
 const unread=(notifications||[]).filter(n=>!n.read_at).length;
 return <main className="notification-page"><header><Link className="brand" href="/">SONORA<span className="brand-dot">.</span></Link><Link href="/account">Account</Link></header><section><div className="notification-heading"><div><div className="eyebrow">YOUR SONORA UPDATES</div><h1>Notifications.</h1><p>Important moments and updates, all in one place.</p></div>{unread>0&&<form action={markAllNotificationsReadAction}><button className="outline-button">Mark all as read</button></form>}</div>{notifications?.length?<div className="notification-list">{notifications.map(n=><article className={n.read_at?"notification-read":"notification-unread"} key={n.id}><span className="notification-dot"/><div><small>{n.type.replaceAll("_"," ")} · {new Date(n.created_at).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</small><strong>{n.title}</strong><p>{n.body}</p>{n.action_url&&<Link href={n.action_url}>Open ↗</Link>}</div>{!n.read_at&&<form action={markNotificationReadAction}><input type="hidden" name="notificationId" value={n.id}/><button type="submit">Mark read</button></form>}</article>)}</div>:<div className="dashboard-empty"><strong>You&apos;re all caught up.</strong><p>When something important happens, you&apos;ll find it here.</p></div>}</section></main>;
}
