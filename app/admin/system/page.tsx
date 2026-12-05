import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
function keyReady(value:string|undefined){if(!value)return false;if(/^[0-9a-f]{64}$/i.test(value))return true;return Buffer.from(value,"base64").length===32;}
export default async function AdminSystemPage(){
 const env:[string,boolean][]=[
  ["Public site URL",Boolean(process.env.NEXT_PUBLIC_SITE_URL)],
  ["Supabase project URL",Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL)],
  ["Supabase public key",Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)],
  ["Supabase service role",Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)],
  ["Paystack secret key",Boolean(process.env.PAYSTACK_SECRET_KEY)],
  ["Paystack webhook secret",Boolean(process.env.PAYSTACK_WEBHOOK_SECRET)],
  ["Resend API key",Boolean(process.env.RESEND_API_KEY)],
  ["Verified sender address",Boolean(process.env.EMAIL_FROM)],
  ["Email outbox encryption key",keyReady(process.env.EMAIL_ENCRYPTION_KEY)],
  ["Ticket QR encryption key",keyReady(process.env.TICKET_TOKEN_ENCRYPTION_KEY)],
  ["Scheduled job secret",Boolean(process.env.CRON_SECRET)]
 ];
 let database="unavailable";try{const admin=createAdminClient();const {error}=await admin.from("profiles").select("id",{head:true,count:"exact"});database=error?"error":"connected";}catch{database="not configured";}
 const missing=env.filter(([,ready])=>!ready).length;const paystackMode=process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_live_")?"Live key":process.env.PAYSTACK_SECRET_KEY?.startsWith("sk_test_")?"Test key":"Unknown";
 return <section className="admin-content"><div className="admin-page-heading"><div><div className="eyebrow">DEPLOYMENT READINESS</div><h1>System status</h1><p>Configuration checks only. Secret values are never displayed.</p></div></div><div className="system-status-summary"><div><small>CONFIGURATION</small><strong>{missing===0?"All required values present":missing+" item(s) missing"}</strong></div><div><small>DATABASE</small><strong>{database}</strong></div><div><small>PAYSTACK KEY</small><strong>{paystackMode}</strong></div></div><div className="system-check-list">{env.map(([label,ready])=><div key={label}><span>{label}</span><b className={ready?"system-ready":"system-missing"}>{ready?"Configured":"Missing / invalid"}</b></div>)}</div><div className="system-status-note"><strong>Before enabling live payments</strong><p>Apply every Supabase migration, verify Paystack webhook delivery, configure both encryption keys, test email retries and settlement jobs, and complete the legal review. A configured value does not prove that the external service is working correctly.</p><a href="https://github.com/bluehavensstudios-droid/bhseventsticket/blob/feature/sonora-inspired-experience/README.md" target="_blank" rel="noreferrer">Open setup and deployment guide ↗</a></div></section>;
}
