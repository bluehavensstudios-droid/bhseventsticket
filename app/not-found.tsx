import Link from "next/link";
export default function NotFound(){
 return <main className="system-error-page"><div className="eyebrow">404 · WRONG TURN</div><h1>This moment<br/><em>isn&apos;t here.</em></h1><p>The page may have moved, the link may be incorrect, or the event is no longer available.</p><div><Link className="button" href="/">Back to home ↗</Link><Link className="outline-button" href="/events">Explore events</Link></div></main>;
}
