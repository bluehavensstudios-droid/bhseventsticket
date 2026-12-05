import { createClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export default async function AdminAuditPage(){
 const supabase=await createClient();
 const {data:logs}=await supabase.from("audit_logs").select("id,action,entity_type,entity_id,before_data,after_data,created_at,profiles(full_name,email)").order("created_at",{ascending:false}).limit(200);
 return <section className="admin-content"><div className="admin-page-heading"><div><div className="eyebrow">SECURITY & ACCOUNTABILITY</div><h1>Audit trail</h1><p>Recent administrator and operational actions recorded by the platform.</p></div></div>{logs?.length?<div className="audit-list">{logs.map(log=>{const actor=Array.isArray(log.profiles)?log.profiles[0]:log.profiles;return <article key={log.id}><div className="audit-top"><strong>{log.action.replaceAll("_"," ")}</strong><small>{new Date(log.created_at).toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</small></div><div className="audit-meta">{actor?.full_name||actor?.email||"System"} · {log.entity_type}{log.entity_id?" · "+log.entity_id:""}</div>{log.after_data&&<details><summary>View recorded details</summary><pre>{JSON.stringify(log.after_data,null,2)}</pre></details>}</article>})}</div>:<div className="admin-empty">No audit events have been recorded yet.</div>}</section>;
}
