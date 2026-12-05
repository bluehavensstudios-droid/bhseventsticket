import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";
export const revalidate=3600;
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const site=process.env.NEXT_PUBLIC_SITE_URL||"https://example.com";
 const staticPages=["","/events","/contact","/terms","/privacy"].map(path=>({url:site+path,lastModified:new Date(),changeFrequency:"weekly" as const,priority:path===""?1:0.4}));
 try{
  const supabase=await createClient();const {data}=await supabase.from("events").select("slug,updated_at,starts_at").eq("status","published").eq("visibility","public").gte("starts_at",new Date().toISOString()).limit(5000);
  const eventPages=(data||[]).map(event=>({url:site+"/events/"+event.slug,lastModified:new Date(event.updated_at),changeFrequency:"daily" as const,priority:0.8}));
  return [...staticPages,...eventPages];
 }catch{return staticPages;}
}
