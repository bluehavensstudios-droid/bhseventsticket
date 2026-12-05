import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock3, MapPin, Share2, ShieldCheck, Users } from "lucide-react";
import { publicEvents, formatNaira } from "@/lib/events";
import TicketSelector from "./TicketSelector";

export function generateStaticParams() {
  return publicEvents.map((event) => ({ slug: event.slug }));
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = publicEvents.find((item) => item.slug === slug);
  if (!event) notFound();

  return (
    <main className="event-page">
      <header className="event-page-nav">
        <Link className="event-back" href="/"><ArrowLeft size={16}/> Back to discover</Link>
        <Link className="event-brand" href="/"><span className="brand-mark"><i/><i/><i/><i/><i/></span> SONORA<span>.</span></Link>
        <a className="event-nav-cta" href="#tickets">Get tickets <ArrowUpRight size={15}/></a>
      </header>
      <div className="event-hero">
        <img src={event.image} alt={event.title}/>
        <div className="event-hero-overlay"/>
        <div className="event-hero-content">
          <span className="event-kicker">{event.category.toUpperCase()} <span>•</span> LAGOS, NIGERIA</span>
          <h1>{event.title}</h1>
          <p>Good people. Great energy. One unforgettable experience.</p>
        </div>
        <span className="event-hero-index">SONORA EVENTS / 001</span>
      </div>
      <div className="event-content">
        <div className="event-main-column">
          <div className="event-facts">
            <div><span><CalendarDays size={17}/></span><small>DATE</small><strong>{event.dateLabel}</strong></div>
            <div><span><Clock3 size={17}/></span><small>TIME</small><strong>{event.startTime} – {event.endTime}</strong></div>
            <div><span><MapPin size={17}/></span><small>LOCATION</small><strong>{event.venue}, {event.city}</strong></div>
          </div>
          <section className="event-about">
            <span className="event-kicker">THE EXPERIENCE</span>
            <h2>More than a date<br/>on your calendar.</h2>
            <p>{event.description}</p>
            <div className="event-tags">{event.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
          </section>
          <section className="event-location">
            <span className="event-kicker">WHERE IT HAPPENS</span>
            <h3>{event.venue}</h3>
            <p><MapPin size={15}/>{event.address}, {event.city}</p>
            <div className="location-placeholder"><MapPin size={25}/><span>EVENT LOCATION</span><small>{event.address}, {event.city}</small></div>
          </section>
          <section className="event-organiser">
            <div className="organiser-avatar"><Users size={22}/></div>
            <div><span className="event-kicker">PRESENTED BY</span><h3>{event.organiser}</h3><p>{event.organiserDescription}</p></div>
          </section>
        </div>
        <aside className="event-side-column">
          <div className="event-purchase-card">
            <span className="event-kicker">YOUR NEXT MOMENT</span>
            <strong className="event-from-price">From {formatNaira(event.priceFrom)}</strong>
            <p>Choose your ticket and get ready for an unforgettable experience.</p>
            <a className="event-primary-cta" href="#tickets">Explore tickets <ArrowUpRight size={16}/></a>
            <div className="event-trust"><ShieldCheck size={15}/> Secure checkout when payments are enabled</div>
            <a className="event-share" href={`https://wa.me/?text=${encodeURIComponent(`${event.title} — ${event.dateLabel}. Find event details here: ${process.env.NEXT_PUBLIC_SITE_URL ?? "https://sonora.events"}/events/${event.slug}`)}`} target="_blank" rel="noreferrer"><Share2 size={15}/> Share event on WhatsApp</a>
          </div>
        </aside>
        <TicketSelector event={event}/>
      </div>
      <footer className="event-page-footer"><Link href="/">SONORA<span>.</span></Link><span>FOR THE MOMENTS THAT MOVE YOU.</span><Link href="/#events">Discover more events <ArrowUpRight size={13}/></Link></footer>
    </main>
  );
}
