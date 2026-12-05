import Link from "next/link";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function AdminLayout({children}:{children:React.ReactNode}){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in");
 const {data:profile}=await supabase.from("profiles").select("role,full_name").eq("id",user.id).maybeSingle();
 if(profile?.role!=="admin")redirect("/account");
 return <div className="admin-shell"><aside className="admin-sidebar"><Link className="brand" href="/">SONORA<span className="brand-dot">.</span></Link><span className="admin-sidebar-label">PLATFORM CONTROL</span><nav><Link href="/admin">Overview</Link><Link href="/admin/events">Event moderation</Link><Link href="/admin/organisers">Organisers</Link><Link href="/admin/commissions">Commissions</Link><Link href="/admin/finance">Finance</Link><Link href="/admin/payouts">Payouts</Link><Link href="/admin/audit">Audit trail</Link><Link href="/admin/email">Email delivery</Link><Link href="/admin/support">Support inbox</Link><Link href="/admin/system">System status</Link><Link href="/admin/users">Users</Link></nav><div className="admin-sidebar-bottom"><small>{profile.full_name||"Administrator"}</small><Link href="/account">Back to account ↗</Link></div></aside><main className="admin-main">{children}</main></div>;
}
