import { describe,expect,it } from "vitest";
import { supportMessageSchema } from "./support";

const valid={name:"Ada Example",email:"ada@example.com",subject:"Ticket question",message:"I need help locating the tickets I purchased yesterday.",website:""};
describe("supportMessageSchema",()=>{
 it("accepts a valid support request and trims its fields",()=>{
  const parsed=supportMessageSchema.parse({...valid,name:" Ada Example ",email:" ada@example.com "});
  expect(parsed.name).toBe("Ada Example");
  expect(parsed.email).toBe("ada@example.com");
 });
 it("rejects malformed email and undersized message",()=>{
  expect(supportMessageSchema.safeParse({...valid,email:"not-an-email"}).success).toBe(false);
  expect(supportMessageSchema.safeParse({...valid,message:"help"}).success).toBe(false);
 });
 it("rejects oversized fields",()=>{
  expect(supportMessageSchema.safeParse({...valid,subject:"x".repeat(141)}).success).toBe(false);
  expect(supportMessageSchema.safeParse({...valid,message:"x".repeat(5001)}).success).toBe(false);
 });
 it("rejects submissions that fill the honeypot",()=>{
  expect(supportMessageSchema.safeParse({...valid,website:"https://spam.example"}).success).toBe(false);
 });
});
