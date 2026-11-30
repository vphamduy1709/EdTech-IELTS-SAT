import { z } from "zod";

// overall-design.md §3.1: mặc định page=1, pageSize=50, tối đa 100.
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
}
