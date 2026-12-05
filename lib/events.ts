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

/** Format NGN minor units (kobo) as a user-facing amount. */
export function formatNaira(amountInKobo: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(amountInKobo / 100);
}
