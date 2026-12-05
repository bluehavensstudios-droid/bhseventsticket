import Link from "next/link";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/auth/actions";
import { updateProfileAction } from "./actions";

export const dynamic = "force-dynamic";
export default async function AccountPage({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}) {
  const query=await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");
  const { data: profile } = await supabase.from("profiles").select("full_name,role,avatar_url,phone").eq("id",user.id).maybeSingle();
  return <main className="account-page"><header><Link className="auth-brand" href="/">SONORA<span>.</span></Link><form action={signOutAction}><button className="signout-button">Sign out</button></form></header><section className="account-welcome"><div className="eyebrow">YOUR SONORA ACCOUNT</div><h1>Welcome{profile?.full_name ? ", " + profile.full_name.split(" ")[0] : " back"}.</h1><p>Your account is ready. Discover experiences or start building one of your own.</p><div className="account-actions"><Link className="button" href="/#events">Explore events ↗</Link><Link className="outline-button" href="/tickets">My tickets ↗</Link><Link className="outline-button" href="/account/orders">Order history ↗</Link><Link className="outline-button" href="/notifications">Notifications ↗</Link><Link className="outline-button" href="/organiser/start">Start hosting events ↗</Link></div></section>{query.saved&&<div className="auth-success">Profile updated.</div>}{query.error&&<div className="auth-alert">Please check your profile details and try again.</div>}<form action={updateProfileAction} className="account-profile-form"><h2>Your profile</h2><label>Full name<input name="fullName" defaultValue={profile?.full_name||""} required minLength={2} maxLength={100}/></label><label>Phone number <span>Optional</span><input name="phone" defaultValue={profile?.phone||""} maxLength={30} placeholder="+234..."/></label><button className="button" type="submit">Save profile ↗</button></form><div className="account-note"><strong>Account role</strong><span>{profile?.role || "customer"}</span><small>Organiser access is activated after onboarding and verification. Admin access is assigned separately by the platform.</small></div></main>;
}
