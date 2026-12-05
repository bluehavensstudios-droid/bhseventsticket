import Link from "next/link";
import { signInAction, googleSignInAction } from "@/app/auth/actions";

const messages: Record<string, string> = {
  invalid: "Enter a valid email and password.",
  credentials: "We couldn't sign you in with those details.",
  google: "Google sign-in is unavailable. Check OAuth configuration and try again.",
  callback: "Your sign-in link could not be verified. Please try again.",
};
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const params = await searchParams;
  return <main className="auth-page"><Link className="auth-brand" href="/">SONORA<span>.</span></Link><section className="auth-panel">
    <div className="eyebrow">WELCOME BACK</div><h1>Good to see<br/>you again.</h1><p>Sign in to keep your plans, tickets and favourite events together.</p>
    {params.error && <div className="auth-alert" role="alert">{messages[params.error] || "Something went wrong. Please try again."}</div>}
    {params.notice === "verify-email" && <div className="auth-success" role="status">Account created. Check your inbox to verify your email before signing in.</div>}
    <form action={signInAction} className="auth-form"><label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label><label>Password<input name="password" type="password" autoComplete="current-password" required placeholder="Your password"/></label><div className="auth-forgot"><Link href="/auth/forgot-password">Forgot password?</Link></div><button className="button auth-submit" type="submit">Sign in <span>↗</span></button></form>
    <div className="auth-divider"><span/> OR CONTINUE WITH <span/></div><form action={googleSignInAction}><button className="google-button" type="submit"><b>G</b> Continue with Google</button></form>
    <div className="auth-foot">New to SONORA? <Link href="/auth/sign-up">Create an account</Link></div>
  </section><footer className="auth-legal">SECURE ACCESS · YOUR NEXT MOMENT AWAITS</footer></main>;
}
