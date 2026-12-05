import type { MetadataRoute } from "next";
export default function robots():MetadataRoute.Robots{
 const site=process.env.NEXT_PUBLIC_SITE_URL||"https://example.com";
 return {rules:{userAgent:"*",allow:"/",disallow:["/admin/","/organiser/","/account/","/auth/","/api/","/tickets/","/notifications/"]},sitemap:site+"/sitemap.xml"};
}
