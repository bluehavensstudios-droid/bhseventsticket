"use client";
import "./globals.css";
export default function GlobalError({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <html lang="en"><body><main className="system-error-page"><div className="eyebrow">TEMPORARY SYSTEM ERROR</div><h1>We&apos;ll be<br/><em>right back.</em></h1><p>A system error interrupted this page. Please try again.</p><button className="button" onClick={()=>reset()}>Reload experience ↗</button></main></body></html>;
}
