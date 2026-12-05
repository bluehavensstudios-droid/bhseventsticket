import { describe, expect, it } from "vitest";
import { calculateCommission } from "./money";

describe("calculateCommission",()=>{
 it("calculates percentage commission in integer minor units",()=>{
  expect(calculateCommission(2_000_000,{percentageBps:500,fixedFee:0})).toEqual({
   grossAmount:2_000_000,platformCommission:100_000,organizerNetBeforeGateway:1_900_000
  });
 });
 it("adds fixed charges and applies minimum and maximum caps",()=>{
  expect(calculateCommission(100_000,{percentageBps:100,fixedFee:500,minFee:2_000,maxFee:3_000}).platformCommission).toBe(2_000);
  expect(calculateCommission(1_000_000,{percentageBps:5_000,fixedFee:0,maxFee:20_000}).platformCommission).toBe(20_000);
 });
 it("never charges more than the gross ticket value",()=>{
  expect(calculateCommission(500,{percentageBps:10_000,fixedFee:5_000}).platformCommission).toBe(500);
 });
 it("uses exact integer arithmetic for very large safe amounts",()=>{
  const result=calculateCommission(Number.MAX_SAFE_INTEGER,{percentageBps:9999,fixedFee:Number.MAX_SAFE_INTEGER});
  expect(result.platformCommission).toBe(Number.MAX_SAFE_INTEGER);
  expect(result.organizerNetBeforeGateway).toBe(0);
 });
 it("rejects invalid fee caps",()=>{
  expect(()=>calculateCommission(100,{percentageBps:100,fixedFee:0,minFee:-1})).toThrow();
  expect(()=>calculateCommission(100,{percentageBps:100,fixedFee:0,minFee:200,maxFee:100})).toThrow();
 });
 it("rejects unsafe or invalid monetary inputs",()=>{
  expect(()=>calculateCommission(-1,{percentageBps:100,fixedFee:0})).toThrow();
  expect(()=>calculateCommission(Number.MAX_SAFE_INTEGER+1,{percentageBps:100,fixedFee:0})).toThrow();
  expect(()=>calculateCommission(100,{percentageBps:10_001,fixedFee:0})).toThrow();
 });
});
