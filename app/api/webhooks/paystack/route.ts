import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { verifyAndCompletePaystackPayment } from "@/lib/payments/verify-paystack";

export async function POST(request:Request){
 const secret=process.env.PAYSTACK_SECRET_KEY;
 if(!secret)return NextResponse.json({error:"Webhook is not configured."},{status:503});
 const signature=request.headers.get("x-paystack-signature");
 if(!signature)return NextResponse.json({error:"Missing signature."},{status:401});
 const raw=await request.text();
 const expected=createHmac("sha512",secret).update(raw).digest("hex");
 const provided=Buffer.from(signature,"utf8"),calculated=Buffer.from(expected,"utf8");
 if(provided.length!==calculated.length||!timingSafeEqual(provided,calculated))return NextResponse.json({error:"Invalid webhook signature."},{status:401});
 let event:{event?:string;data?:{reference?:string}};
 try{event=JSON.parse(raw);}catch{return NextResponse.json({error:"Invalid payload."},{status:400});}
 if(event.event!=="charge.success"||!event.data?.reference)return NextResponse.json({received:true});
 try{
  await verifyAndCompletePaystackPayment(event.data.reference);
  return NextResponse.json({received:true});
 }catch(error){
  const message=error instanceof Error?error.message:"Payment processing failed";
  return NextResponse.json({error:message},{status:500});
 }
}
