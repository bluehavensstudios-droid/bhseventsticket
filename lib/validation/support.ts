import { z } from "zod";

export const supportMessageSchema=z.object({
 name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254),
 subject:z.string().trim().min(4).max(140),
 message:z.string().trim().min(20).max(5000),
 website:z.string().max(0),
});
