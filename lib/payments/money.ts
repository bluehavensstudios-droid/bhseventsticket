export type CommissionRule = {
  percentageBps: number;
  fixedFee: number;
  minFee?: number | null;
  maxFee?: number | null;
};
export type CommissionBreakdown = {
  grossAmount: number;
  platformCommission: number;
  organizerNetBeforeGateway: number;
};

/** Amounts are integer minor units (kobo for NGN). Use only with server-loaded rules. */
export function calculateCommission(grossAmount: number, rule: CommissionRule): CommissionBreakdown {
  if (!Number.isSafeInteger(grossAmount) || grossAmount < 0) throw new Error("Gross amount must be a non-negative safe integer.");
  if (!Number.isInteger(rule.percentageBps) || rule.percentageBps < 0 || rule.percentageBps > 10_000) throw new Error("Commission must be between 0 and 10,000 basis points.");
  if (!Number.isSafeInteger(rule.fixedFee) || rule.fixedFee < 0) throw new Error("Fixed fee must be a non-negative safe integer.");
  let commission = Math.floor((grossAmount * rule.percentageBps) / 10_000) + rule.fixedFee;
  if (rule.minFee != null) commission = Math.max(commission, rule.minFee);
  if (rule.maxFee != null) commission = Math.min(commission, rule.maxFee);
  commission = Math.min(commission, grossAmount);
  return { grossAmount, platformCommission: commission, organizerNetBeforeGateway: grossAmount - commission };
}
