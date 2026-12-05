import { describe,expect,it } from "vitest";
import { refundRequestSchema } from "./refund";

const valid={orderId:"550e8400-e29b-41d4-a716-446655440000",reason:"I can no longer attend this event and would like to request a refund."};
describe("refundRequestSchema",()=>{
 it("accepts a valid order and trims the reason",()=>{
  expect(refundRequestSchema.parse({...valid,reason:"  "+valid.reason+"  "}).reason).toBe(valid.reason);
 });
 it("rejects malformed order IDs and short reasons",()=>{
  expect(refundRequestSchema.safeParse({...valid,orderId:"not-a-uuid"}).success).toBe(false);
  expect(refundRequestSchema.safeParse({...valid,reason:"Please refund"}).success).toBe(true);
  expect(refundRequestSchema.safeParse({...valid,reason:"short"}).success).toBe(false);
 });
 it("rejects reasons longer than 1500 characters",()=>{
  expect(refundRequestSchema.safeParse({...valid,reason:"x".repeat(1501)}).success).toBe(false);
 });
});
