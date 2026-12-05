import Link from "next/link";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updatePasswordAction } from "@/app/auth/actions";
export const dynamic = "force-dynamic";
export default async function ResetPasswordPage({searchParams}:{searchParams:Promise<{error?:string}>}){
 const params=await searchParams;const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/auth/sign-in?error=callback");
 return <main className="auth-page"><Link className="auth-brand" href="/">SONORA<span>.</span></Link><section className="auth-panel"><div className="eyebrow">SECURE YOUR ACCOUNT</div><h1>Choose a new<br/>password.</h1><p>Use at least 10 characters. Avoid reusing a password from another site.</p>{params.error&&<div className="auth-alert" role="alert">{params.error==="invalid"?"Passwords must match and contain at least 10 characters.":"We couldn't update your password. Try again."}</div>}<form action={updatePasswordAction} className="auth-form"><label>New password<input name="password" type="password" required minLength={10} maxLength={128} autoComplete="new-password"/></label><label>Confirm new password<input name="confirmation" type="password" required minLength={10} maxLength={128} autoComplete="new-password"/></label><button className="button auth-submit" type="submit">Update password ↗</button></form></section></main>;
}
