import { NextResponse } from "next/server";
export async function GET(){
 const secret=process.env.PAYSTACK_SECRET_KEY;if(!secret)return NextResponse.json({error:"Bank directory is not configured."},{status:503});
 try{const response=await fetch("https://api.paystack.co/bank?currency=NGN&perPage=100",{headers:{Authorization:"Bearer "+secret},cache:"no-store"});const data=await response.json();if(!response.ok||!data.status)return NextResponse.json({error:"Unable to load banks."},{status:502});return NextResponse.json({banks:(data.data||[]).filter((bank:{active?:boolean})=>bank.active!==false).map((bank:{id:number;name:string;code:string})=>({id:bank.id,name:bank.name,code:bank.code}))});}catch{return NextResponse.json({error:"Bank directory is temporarily unavailable."},{status:502});}
}
