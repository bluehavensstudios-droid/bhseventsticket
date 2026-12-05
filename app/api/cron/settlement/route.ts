import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { retryTicketEmailOutbox } from "@/lib/payments/verify-paystack";
export async function GET(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)return NextResponse.json({error:"Unauthorized"},{status:401});
 try{
  const admin=createAdminClient();
  const [expired,released]=await Promise.all([
   admin.rpc("expire_stale_checkout_orders"),
   admin.rpc("release_matured_organizer_balances")
  ]);
  if(expired.error||released.error)return NextResponse.json({error:"Scheduled settlement task failed."},{status:500});
  const processedEmails=await retryTicketEmailOutbox();
  return NextResponse.json({ok:true,expiredOrders:expired.data||0,releasedLedgerEntries:released.data||0,processedEmails,ranAt:new Date().toISOString()});
 }catch{return NextResponse.json({error:"Scheduled settlement task is unavailable."},{status:500});}
}
