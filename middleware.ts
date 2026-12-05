import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request:NextRequest){
 let response=NextResponse.next({request});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key)return response;
 const supabase=createServerClient(url,key,{cookies:{
  getAll:()=>request.cookies.getAll(),
  setAll(values: { name: string; value: string; options: import("@supabase/ssr").CookieOptions }[]){values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}
 }});
 const {data:{user}}=await supabase.auth.getUser();
 if(user){
  const {data:profile}=await supabase.from("profiles").select("account_status").eq("id",user.id).maybeSingle();
  if(profile?.account_status==="suspended"){
   if(request.nextUrl.pathname.startsWith("/api/"))return NextResponse.json({error:"This account is suspended."},{status:403});
   if(request.nextUrl.pathname!=="/account/suspended")return NextResponse.redirect(new URL("/account/suspended",request.url));
  }
 }
 return response;
}
export const config={matcher:["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"]};
