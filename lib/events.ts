export type PublicEvent = {
  id: string;
  slug: string;
  category: string;
  title: string;
  description: string;
  dateLabel: string;
  dateISO: string;
  startTime: string;
  endTime: string;
  venue: string;
  address: string;
  city: string;
  priceFrom: number;
  currency: "NGN";
  image: string;
  organiser: string;
  organiserDescription: string;
  tags: string[];
  tickets: { id: string; name: string; description: string; price: number; available: number }[];
};

export const publicEvents: PublicEvent[] = [
  {
    id: "evt_lagos_sound",
    slug: "the-lagos-sound",
    category: "Live music",
    title: "The Lagos Sound",
    description: "A night built around the sounds shaping the city. Come ready for live performances, unexpected collaborations and the kind of energy that only happens when everyone is in the room.",
    dateLabel: "Saturday, 16 January 2027",
    dateISO: "2027-01-16",
    startTime: "6:00 PM",
    endTime: "Late",
    venue: "Landmark Beach",
    address: "Water Corporation Road, Victoria Island",
    city: "Lagos, Nigeria",
    priceFrom: 15000,
    currency: "NGN",
    image: "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1600&q=90",
    organiser: "SONORA Live",
    organiserDescription: "Curating live experiences and unforgettable nights across Lagos.",
    tags: ["Live music", "Outdoor", "All ages"],
    tickets: [
      { id: "regular", name: "Regular Access", description: "General admission to the event.", price: 15000, available: 240 },
      { id: "vip", name: "VIP Access", description: "Priority entrance and access to the VIP viewing area.", price: 45000, available: 60 },
      { id: "vvip", name: "VVIP Experience", description: "Premium access and a dedicated hospitality area.", price: 90000, available: 20 }
    ]
  },
  {
    id: "evt_afterglow",
    slug: "afterglow-festival",
    category: "Festivals",
    title: "Afterglow Festival",
    description: "A full-day celebration of music, art and culture. Discover new sounds, meet your people and stay for the moments after sunset.",
    dateLabel: "Saturday, 23 January 2027",
    dateISO: "2027-01-23",
    startTime: "2:00 PM",
    endTime: "11:00 PM",
    venue: "Eko Atlantic",
    address: "Eko Boulevard, Victoria Island",
    city: "Lagos, Nigeria",
    priceFrom: 25000,
    currency: "NGN",
    image: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1600&q=90",
    organiser: "Afterglow Collective",
    organiserDescription: "Independent festival producers bringing music and creative communities together.",
    tags: ["Festival", "Outdoor", "18+"],
    tickets: [
      { id: "early", name: "Early Bird", description: "Limited early access festival pass.", price: 25000, available: 100 },
      { id: "general", name: "General Admission", description: "Full-day festival access.", price: 35000, available: 400 },
      { id: "vip", name: "VIP Pass", description: "Dedicated entry and premium viewing area.", price: 75000, available: 80 }
    ]
  },
  {
    id: "evt_colours",
    slug: "a-night-in-colours",
    category: "Arts & culture",
    title: "A Night in Colours",
    description: "An intimate evening celebrating contemporary African creativity through music, visual art and shared experiences.",
    dateLabel: "Saturday, 6 February 2027",
    dateISO: "2027-02-06",
    startTime: "5:00 PM",
    endTime: "10:00 PM",
    venue: "The Ark",
    address: "Lekki Phase 1",
    city: "Lagos, Nigeria",
    priceFrom: 8500,
    currency: "NGN",
    image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&q=90",
    organiser: "The Culture Room",
    organiserDescription: "Creating spaces for art, culture and community.",
    tags: ["Arts", "Culture", "Community"],
    tickets: [
      { id: "standard", name: "Standard Entry", description: "Admission to the event.", price: 8500, available: 150 },
      { id: "supporter", name: "Culture Supporter", description: "Admission plus a limited-edition event print.", price: 18000, available: 35 }
    ]
  }
];

export function formatNaira(amount: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0
  }).format(amount);
}
