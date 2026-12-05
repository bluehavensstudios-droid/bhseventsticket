import { NextResponse } from "next/server";
import { verifyAndCompletePaystackPayment } from "@/lib/payments/verify-paystack";
export async function GET(request:Request){
 const url=new URL(request.url);const reference=url.searchParams.get("reference");
 if(!reference)return NextResponse.redirect(new URL("/checkout/failed?reason=missing_reference",url.origin));
 try{
  const result=await verifyAndCompletePaystackPayment(reference);
  return NextResponse.redirect(new URL("/checkout/success?order="+encodeURIComponent(result.orderId),url.origin));
 }catch{
  return NextResponse.redirect(new URL("/checkout/failed?reason=verification_pending",url.origin));
 }
}
