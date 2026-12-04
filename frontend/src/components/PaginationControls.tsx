import type { Pagination } from "../lib/api-client.ts";

interface Props {
  pagination: Pagination;
  disabled?: boolean;
  onPage: (page: number) => void;
  label: string;
}

export function PaginationControls({ pagination, disabled, onPage, label }: Props) {
  const { page, pageSize, total } = pagination;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav className="pagination-controls classroom-pagination" aria-label={label}>
      <button type="button" disabled={disabled || page <= 1} onClick={() => onPage(page - 1)}>Trang trước</button>
      <span>Trang {page}/{pages} · {total} mục</span>
      <button type="button" disabled={disabled || page >= pages} onClick={() => onPage(page + 1)}>Trang sau</button>
    </nav>
  );
}
