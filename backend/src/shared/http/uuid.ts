const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Id không đúng định dạng UUID được coi như không tìm thấy, tránh lỗi DB và lộ thông tin. */
export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
