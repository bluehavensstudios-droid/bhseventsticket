"use client";
import { useEffect,useRef,useState } from "react";
import { BrowserQRCodeReader } from "@zxing/browser";
type Result={result:string;message:string;ticket_id?:string;attendee_name?:string;ticket_status?:string;event_name?:string};
export default function TicketScanner({eventId}:{eventId:string}){
 const [token,setToken]=useState("");const [busy,setBusy]=useState(false);const [camera,setCamera]=useState(false);const [result,setResult]=useState<Result|null>(null);const [error,setError]=useState("");
 const videoRef=useRef<HTMLVideoElement>(null);const controlsRef=useRef<{stop:()=>void}|null>(null);
 async function validate(value:string){
  setBusy(true);setError("");setResult(null);
  try{const response=await fetch("/api/check-in/validate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({eventId,token:value})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Validation failed");setResult(data as Result);}
  catch(e){setError(e instanceof Error?e.message:"Unable to validate ticket.");}
  finally{setBusy(false);}
 }
 async function startCamera(){
  setError("");setCamera(true);
  try{
   const video=videoRef.current;
   if(!video)throw new Error("Camera preview is not ready.");
   const reader=new BrowserQRCodeReader();
   const controls=await reader.decodeFromVideoDevice(undefined,video,(decoded)=>{
    if(decoded){const value=decoded.getText();controlsRef.current?.stop();setCamera(false);setToken(value);void validate(value);}
   });
   controlsRef.current=controls;
  }catch(e){setCamera(false);setError(e instanceof Error?e.message:"Camera access was not available.");}
 }
 function stopCamera(){controlsRef.current?.stop();controlsRef.current=null;setCamera(false);}
 useEffect(()=>{return ()=>{controlsRef.current?.stop();};},[]);
 return <section className="ticket-scanner"><div className="eyebrow">DOOR MANAGEMENT</div><h2>Scan a ticket.</h2><p>Use the attendee&apos;s QR code or enter the secure ticket code manually.</p>
  <div className="scanner-actions"><button type="button" className="button" onClick={camera?stopCamera:startCamera}>{camera?"Stop camera":"Open camera scanner"}</button></div>
  {camera&&<div className="scanner-video-wrap"><video ref={videoRef} muted playsInline/><span>Hold the QR code inside the frame</span></div>}
  <form onSubmit={e=>{e.preventDefault();void validate(token.trim());}} className="scanner-manual"><label>Manual QR token<input value={token} onChange={e=>setToken(e.target.value)} placeholder="Paste ticket QR token" required minLength={32}/></label><button className="outline-button" disabled={busy||token.trim().length<32}>{busy?"Checking…":"Validate ticket"}</button></form>
  {error&&<div className="scanner-result scanner-invalid" role="alert">{error}</div>}
  {result&&<div className={result.result==="accepted"?"scanner-result scanner-valid":"scanner-result scanner-invalid"} role="status"><strong>{result.message}</strong>{result.attendee_name&&<span>{result.attendee_name}</span>}{result.ticket_id&&<small>{result.ticket_id} · {result.event_name}</small>}</div>}
 </section>;
}
