"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Minus, Plus, Ticket } from "lucide-react";
import { formatNaira, type PublicEvent } from "@/lib/events";

export default function TicketSelector({ event }: { event: PublicEvent }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const selected = useMemo(
    () => event.tickets.filter((ticket) => (quantities[ticket.id] ?? 0) > 0),
    [event.tickets, quantities]
  );
  const totalQuantity = selected.reduce((sum, ticket) => sum + quantities[ticket.id], 0);
  const subtotal = selected.reduce((sum, ticket) => sum + ticket.price * quantities[ticket.id], 0);

  function update(ticketId: string, delta: number, available: number) {
    setQuantities((current) => {
      const next = Math.max(0, Math.min(available, (current[ticketId] ?? 0) + delta));
      return { ...current, [ticketId]: next };
    });
  }

  return (
    <section className="ticket-selector" id="tickets">
      <div className="ticket-selector-heading">
        <div><span className="event-kicker">MAKE IT YOUR NIGHT</span><h2>Choose your tickets</h2></div>
        <span className="secure-note"><Ticket size={15}/> Digital tickets</span>
      </div>
      <div className="ticket-options">
        {event.tickets.map((ticket) => {
          const quantity = quantities[ticket.id] ?? 0;
          return (
            <div className={quantity ? "ticket-option ticket-option-selected" : "ticket-option"} key={ticket.id}>
              <div className="ticket-option-copy">
                <strong>{ticket.name}</strong>
                <p>{ticket.description}</p>
                <span>{ticket.available} available</span>
              </div>
              <div className="ticket-option-action">
                <strong>{formatNaira(ticket.price)}</strong>
                <div className="quantity-control">
                  <button type="button" onClick={() => update(ticket.id, -1, ticket.available)} aria-label={`Remove one ${ticket.name}`} disabled={quantity === 0}><Minus size={14}/></button>
                  <span aria-live="polite">{quantity}</span>
                  <button type="button" onClick={() => update(ticket.id, 1, ticket.available)} aria-label={`Add one ${ticket.name}`} disabled={quantity >= Math.min(ticket.available, 10)}><Plus size={14}/></button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div className="ticket-summary">
        <div><span>{totalQuantity} {totalQuantity === 1 ? "ticket" : "tickets"} selected</span><strong>{formatNaira(subtotal)}</strong></div>
        <p>Any applicable service fees will be shown before payment.</p>
        <button type="button" className="ticket-continue" disabled={totalQuantity === 0} onClick={() => document.getElementById("checkout-readiness")?.scrollIntoView({ behavior: "smooth", block: "center" })}>
          Review selection <ArrowRight size={16}/>
        </button>
      </div>
      <div className="checkout-readiness" id="checkout-readiness">
        <strong>You&apos;re one step closer.</strong>
        <p>Your selection is ready to review. Online checkout will be enabled when the platform&apos;s inventory, order and verified Paystack payment services are connected. No payment is taken on this preview.</p>
      </div>
    </section>
  );
}
