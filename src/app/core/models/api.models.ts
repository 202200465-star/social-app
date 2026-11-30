/** Envelope every Route Posts endpoint returns on success. */
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: ApiMeta;
}

/** Envelope returned on failure. `errors` may be a list or a single string. */
export interface ApiErrorBody {
  success: false;
  message: string;
  errors?: unknown;
}

export interface Pagination {
  currentPage: number;
  numberOfPages: number;
  limit: number;
  total: number;
  nextPage?: number | null;
}

export interface ApiMeta {
  pagination?: Pagination;
  [key: string]: unknown;
}

/** A page of items, already unwrapped from the API envelope. */
export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
  hasMore: boolean;
}
