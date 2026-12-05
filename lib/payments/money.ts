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
  if (rule.minFee != null && (!Number.isSafeInteger(rule.minFee) || rule.minFee < 0)) throw new Error("Minimum fee must be a non-negative safe integer.");
  if (rule.maxFee != null && (!Number.isSafeInteger(rule.maxFee) || rule.maxFee < 0)) throw new Error("Maximum fee must be a non-negative safe integer.");
  if (rule.minFee != null && rule.maxFee != null && rule.minFee > rule.maxFee) throw new Error("Minimum fee cannot exceed maximum fee.");

  let commission = (BigInt(grossAmount) * BigInt(rule.percentageBps)) / 10_000n + BigInt(rule.fixedFee);
  if (rule.minFee != null && commission < BigInt(rule.minFee)) commission = BigInt(rule.minFee);
  if (rule.maxFee != null && commission > BigInt(rule.maxFee)) commission = BigInt(rule.maxFee);
  if (commission > BigInt(grossAmount)) commission = BigInt(grossAmount);
  const platformCommission = Number(commission);
  return { grossAmount, platformCommission, organizerNetBeforeGateway: grossAmount - platformCommission };
}
