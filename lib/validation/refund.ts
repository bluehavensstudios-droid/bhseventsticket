import { z } from "zod";

export const refundRequestSchema=z.object({
 orderId:z.string().uuid(),
 reason:z.string().trim().min(10).max(1500),
});
