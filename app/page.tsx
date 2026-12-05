"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check,
  ChevronDown, CirclePlay, Headphones, MapPin, Menu, Music2,
  Search, ShieldCheck, Sparkles, Ticket, Users, X, Zap
} from "lucide-react";

const events = [
  { id: 1, slug: "the-lagos-sound", category: "LIVE MUSIC", date: "16 JAN", title: "The Lagos Sound", venue: "Landmark Beach, Lagos", price: "₦15,000", image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=85", tone: "violet" },
  { id: 2, slug: "afterglow-festival", category: "FESTIVAL", date: "23 JAN", title: "Afterglow Festival", venue: "Eko Atlantic, Lagos", price: "₦25,000", image: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1000&q=85", tone: "orange" },
  { id: 3, slug: "a-night-in-colours", category: "CULTURE", date: "06 FEB", title: "A Night in Colours", venue: "The Ark, Lekki", price: "₦8,500", image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=85", tone: "blue" },
];

const categories = ["All events", "Live music", "Festivals", "Conferences", "Arts & culture", "Nightlife"];

export default function Home() {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All events");
  const [menuOpen, setMenuOpen] = useState(false);
  const filteredEvents = useMemo(() => events.filter((event) => {
    const matchesQuery = `${event.title} ${event.venue} ${event.category}`.toLowerCase().includes(query.toLowerCase());
    const normalizedCategory = activeCategory.toLowerCase().replace(/s$/, "");
    const matchesCategory = activeCategory === "All events" || event.category.toLowerCase().includes(normalizedCategory) || (activeCategory === "Arts & culture" && event.category === "CULTURE");
    return matchesQuery && matchesCategory;
  }), [query, activeCategory]);

  return (
    <main>
      <div className="announcement"><Sparkles size={13} /> YOUR NEXT UNFORGETTABLE MOMENT STARTS HERE <span>Discover what’s happening <ArrowUpRight size={13} /></span></div>
      <header className="site-header">
        <a className="brand" href="#" aria-label="SONORA home"><span className="brand-mark"><i/><i/><i/><i/><i/></span> SONORA<span className="brand-dot">.</span></a>
        <nav className={menuOpen ? "main-nav nav-open" : "main-nav"}>
          <a href="#events" onClick={() => setMenuOpen(false)}>Discover</a>
          <a href="#experience" onClick={() => setMenuOpen(false)}>Experience</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#organise" onClick={() => setMenuOpen(false)}>For organisers</a>
        </nav>
        <div className="header-actions"><a className="login-link" href="#login">Log in</a><a className="button button-small" href="#events">Find your tickets <ArrowUpRight size={15}/></a></div>
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
      </header>

      <section className="hero" id="experience">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot"/> MADE FOR THE MOMENTS THAT MOVE YOU</div>
          <h1>FEEL THE<br/>SOUND<span className="period">.</span></h1>
          <div className="script-line">Live the moment<span>✳</span></div>
          <p className="hero-description">The people. The energy. The memories that stay with you. Find your next reason to feel alive.</p>
          <div className="hero-buttons"><a className="button" href="#events"><Ticket size={17}/> Explore events <ArrowUpRight size={16}/></a><a className="watch-link" href="#about"><span><CirclePlay size={19}/></span> How SONORA works</a></div>
          <div className="hero-proof"><div className="avatar-stack"><img src="https://i.pravatar.cc/80?img=47" alt="SONORA community member"/><img src="https://i.pravatar.cc/80?img=12" alt="SONORA community member"/><img src="https://i.pravatar.cc/80?img=32" alt="SONORA community member"/><img src="https://i.pravatar.cc/80?img=5" alt="SONORA community member"/></div><div><strong>Good people. Great energy.</strong><small>Find your crowd at SONORA</small></div></div>
        </div>
        <div className="hero-visual">
          <div className="hero-image-wrap"><img className="hero-image" src="https://images.unsplash.com/photo-1535223289827-42f1e9919769?auto=format&fit=crop&w=1400&q=90" alt="A crowd immersed in a live music and light experience"/><div className="image-shade"/></div>
          <div className="image-label"><span className="label-pulse"/> THE NIGHT IS YOURS <ArrowUpRight size={14}/></div>
          <div className="floating-ticket">
            <div className="ticket-top"><span>SONORA PRESENTS</span><span className="ticket-stamp"><Music2 size={15}/></span></div>
            <div className="ticket-event">ONE NIGHT<br/>TO REMEMBER</div>
            <div className="ticket-meta"><span><CalendarDays size={13}/> 18 JULY 2026</span><span><MapPin size={13}/> LAGOS, NG</span></div>
            <div className="ticket-perforation"><span/><span/><span/><span/><span/><span/><span/><span/></div>
            <div className="ticket-bottom"><span>YOUR MOMENT AWAITS</span><span className="ticket-code">SN—02841</span></div>
          </div>
          <div className="floating-stat"><div className="stat-avatars"><img src="https://i.pravatar.cc/60?img=11" alt=""/><img src="https://i.pravatar.cc/60?img=23" alt=""/><img src="https://i.pravatar.cc/60?img=44" alt=""/><span>+</span></div><strong>120K<span>+</span></strong><small>Moments made together</small></div>
          <div className="visual-caption"><span>01 / 03</span><span>MAKE TONIGHT A STORY</span><ArrowDownRight size={16}/></div>
        </div>
        <div className="hero-side-note">GOOD MUSIC. GOOD PEOPLE. NO ORDINARY NIGHTS.</div>
      </section>

      <section className="ticker-strip" aria-label="SONORA values"><div><span>✳</span> LIVE LOUD <span>✳</span> FEEL MORE <span>✳</span> FIND YOUR PEOPLE <span>✳</span> MAKE MEMORIES <span>✳</span> LIVE LOUD <span>✳</span> FEEL MORE <span>✳</span> FIND YOUR PEOPLE</div></section>

      <section className="events-section section-wrap" id="events">
        <div className="section-heading"><div><div className="eyebrow">THE GOOD STUFF HAPPENS HERE</div><h2>Find your <em>next</em><br/>great moment.</h2></div><a className="text-link" href="#all-events">Explore all events <ArrowUpRight size={17}/></a></div>
        <div className="event-tools"><div className="search-box"><Search size={18}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search events, artists, places..." aria-label="Search events"/><span>⌘ K</span></div><div className="category-list">{categories.map((category) => <button key={category} className={activeCategory === category ? "category active" : "category"} onClick={() => setActiveCategory(category)}>{category}</button>)}</div></div>
        <div className="event-grid">{filteredEvents.map((event) => <article className="event-card" key={event.id}><a href={`/events/${event.slug}`} className="event-image"><img src={event.image} alt={event.title}/><span className="event-date">{event.date}</span><span className="event-arrow"><ArrowUpRight size={18}/></span></a><div className="event-info"><div className="event-category">{event.category}</div><h3>{event.title}</h3><div className="event-venue"><MapPin size={14}/>{event.venue}</div><div className="event-card-bottom"><strong>From {event.price}</strong><span>Get tickets <ArrowUpRight size={14}/></span></div></div></article>)}</div>
        {filteredEvents.length === 0 && <div className="empty-state">No events match that search. Try another name or location.</div>}
        <div className="events-footnote"><span><span className="live-dot"/> CURATED FOR YOUR KIND OF NIGHT</span><span>MORE MOMENTS ARE BEING ADDED <ArrowRight size={14}/></span></div>
      </section>

      <section className="organiser-band" id="organise"><div className="organiser-inner"><div><div className="eyebrow"><Sparkles size={13}/> GOT SOMETHING WORTH GATHERING FOR?</div><h2>Your event.<br/><em>Your people.</em><br/>Our platform.</h2><p>Bring your vision to life. Create an event, sell tickets and spend less time managing the details.</p><a className="button button-light" href="/organiser/start">Start hosting events <ArrowUpRight size={16}/></a></div><div className="organiser-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="organiser-icon"><Headphones size={54}/><Sparkles size={20}/></div><div className="orbit-note note-one"><Zap size={15}/> EASY SETUP</div><div className="orbit-note note-two"><ShieldCheck size={15}/> SECURE CHECKOUT</div><div className="orbit-note note-three"><Users size={15}/> YOUR COMMUNITY</div></div></div></section>

      <section className="trust-section section-wrap" id="about"><div className="trust-item"><span><Ticket size={20}/></span><div><strong>Tickets made simple</strong><small>Find and book in a few easy steps.</small></div></div><div className="trust-item"><span><ShieldCheck size={20}/></span><div><strong>Checkout you can trust</strong><small>Secure payments, clear pricing.</small></div></div><div className="trust-item"><span><Zap size={20}/></span><div><strong>Moments, instantly</strong><small>Your tickets, ready when you are.</small></div></div></section>

      <footer className="footer"><a className="brand" href="#"><span className="brand-mark"><i/><i/><i/><i/><i/></span> SONORA<span className="brand-dot">.</span></a><p>For the moments that move you.</p><div className="footer-links"><a href="#events">Discover</a><a href="#organise">Host an event</a><a href="#about">About</a><a href="mailto:hello@sonora.events">Contact</a></div><div className="footer-bottom"><span>© 2026 SONORA. ALL THE FEELS RESERVED.</span><span>MADE FOR THE MOMENT <span className="brand-dot">✳</span></span></div></footer>
    </main>
  );
}
