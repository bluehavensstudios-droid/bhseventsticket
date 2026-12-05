import Home from "@/app/marketplace-home";
import { createClient } from "@/lib/supabase/server";

export const revalidate = 60;

type EventRow = {
  id: string;
  slug: string;
  title: string;
  starts_at: string;
  venue_name: string | null;
  city: string | null;
  banner_url: string | null;
  event_categories: { name: string } | null;
  ticket_types: { unit_amount: number; currency: string; is_visible: boolean }[];
};

export default async function Page() {
  let events: EventRow[] = [];
  let eventCount = 0;
  try {
    const supabase = await createClient();
    const { data, count } = await supabase
      .from("events")
      .select("id,slug,title,starts_at,venue_name,city,banner_url,event_categories(name),ticket_types(unit_amount,currency,is_visible)", { count: "exact" })
      .eq("status", "published")
      .eq("visibility", "public")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(9);
    events = (data || []) as unknown as EventRow[];
    eventCount = count || 0;
  } catch {
    // An unconfigured project shows the empty marketplace state; no fabricated listings.
  }

  const cards = events.map((event) => {
    const visiblePrices = (event.ticket_types || []).filter((ticket) => ticket.is_visible).map((ticket) => ticket.unit_amount);
    const lowestPrice = visiblePrices.length ? Math.min(...visiblePrices) : null;
    const date = new Date(event.starts_at).toLocaleDateString("en-NG", {
      day: "2-digit", month: "short", timeZone: "Africa/Lagos",
    }).toUpperCase();
    return {
      id: event.id,
      slug: event.slug,
      category: event.event_categories?.name || "EVENT",
      date,
      title: event.title,
      venue: [event.venue_name, event.city].filter(Boolean).join(", ") || "Location announced soon",
      price: lowestPrice === null ? "Pricing soon" : lowestPrice === 0 ? "Free" : "₦" + (lowestPrice / 100).toLocaleString("en-NG"),
      image: event.banner_url || "/event-placeholder.svg",
    };
  });

  return <Home events={cards} eventCount={eventCount} />;
}
