import { z } from "zod";
import { INDUSTRY_IDS } from "@/lib/industries";
import { ROLES } from "@/lib/rbac";
import { HEX_COLOR } from "@/lib/theme";

const name = z
  .string()
  .trim()
  .min(2, "Enter a company name of at least 2 characters")
  .max(40, "Keep the company name to 40 characters");
const brandColor = z.string().toLowerCase().regex(HEX_COLOR, "Choose a colour like #1d4ed8");

export const createCompanySchema = z.object({
  name,
  brandColor,
  industry: z.enum(INDUSTRY_IDS),
  role: z.enum(ROLES),
});
export type CreateCompanyInput = z.infer<typeof createCompanySchema>;

export const updateCompanySchema = z.object({
  name,
  brandColor,
  /** Whole rupees. */
  approvalLimit: z
    .number("Enter the limit in whole rupees")
    .int("Enter the limit in whole rupees")
    .min(0)
    .max(10_00_00_000, "The limit cannot exceed ₹10 crore"),
});
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
