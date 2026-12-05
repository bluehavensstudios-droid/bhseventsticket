import Link from "next/link";
import { signUpAction, googleSignInAction } from "@/app/auth/actions";
export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return <main className="auth-page"><Link className="auth-brand" href="/">SONORA<span>.</span></Link><section className="auth-panel">
    <div className="eyebrow">JOIN THE GOOD TIMES</div><h1>Make room<br/>for more.</h1><p>Create one account to discover events, keep your tickets and host experiences of your own.</p>
    {params.error && <div className="auth-alert" role="alert">{params.error === "invalid" ? "Check your details. Passwords must contain at least 10 characters." : "We couldn't create your account. That email may already be registered."}</div>}
    <form action={signUpAction} className="auth-form"><label>Full name<input name="fullName" autoComplete="name" required minLength={2} maxLength={100} placeholder="Your full name"/></label><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>Password<input name="password" type="password" autoComplete="new-password" required minLength={10} placeholder="At least 10 characters"/></label><button className="button auth-submit" type="submit">Create account <span>↗</span></button></form>
    <div className="auth-divider"><span/> OR SIGN UP WITH <span/></div><form action={googleSignInAction}><button className="google-button" type="submit"><b>G</b> Continue with Google</button></form>
    <div className="auth-foot">Already have an account? <Link href="/auth/sign-in">Sign in</Link></div><small className="auth-terms">By continuing, you agree to our Terms and Privacy Policy.</small>
  </section><footer className="auth-legal">SECURE ACCESS · YOUR NEXT MOMENT AWAITS</footer></main>;
}
