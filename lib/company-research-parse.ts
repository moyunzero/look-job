import {
  companyResearchSchema,
  type CompanyResearch,
} from "@/lib/schemas/company-research";

export function parseCompanyResearch(raw: unknown): CompanyResearch | null {
  const result = companyResearchSchema.safeParse(raw);
  return result.success ? result.data : null;
}
