export function scoreNameCell(fullName: string) {
  // Quote và escape dấu nháy, đồng thời vô hiệu hóa công thức ở đầu ô, kể cả sau khoảng trắng.
  const literal = /^[\t\r\n]|^[\s\p{Cf}]*[=+\-@＝＋－＠]/u.test(fullName) ? `'${fullName}` : fullName;
  return `"${literal.replaceAll('"', '""')}"`;
}
