"use client";
import { useEffect } from "react";
export default function ErrorPage({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 useEffect(()=>{console.error("Application route error:",error);},[error]);
 return <main className="system-error-page"><div className="eyebrow">SOMETHING WENT OFF SCRIPT</div><h1>Let&apos;s try<br/><em>that again.</em></h1><p>We couldn&apos;t load this page. If this happened during checkout, check your order history before trying the payment again.</p><button className="button" onClick={()=>reset()}>Try again ↗</button></main>;
}
