// Bảng quy đổi IELTS Academic Reading 40 câu do nhóm cung cấp 02/12/2026 (mức 10–40 nguồn ghi: IDP Việt Nam).
// Mức 0–9 là band ước tính; nguồn ghi 1–2 câu = 1.0–1.5 và 3–4 câu = 2.0–2.5, ở đây tách lần lượt từng câu.
// ID cố định để upsert: UNIQUE(org_id, code) không chặn trùng khi org_id là NULL.
export const ACADEMIC_READING_40 = {
  id: "b4d5ca1e-0000-4000-8000-000000000040",
  orgId: null,
  code: "ielts_academic_reading_40",
  skill: "reading",
  totalQuestions: 40,
  isDefault: true,
  mapping: [
    { min: 39, max: 40, band: 9.0 },
    { min: 37, max: 38, band: 8.5 },
    { min: 35, max: 36, band: 8.0 },
    { min: 33, max: 34, band: 7.5 },
    { min: 30, max: 32, band: 7.0 },
    { min: 27, max: 29, band: 6.5 },
    { min: 23, max: 26, band: 6.0 },
    { min: 19, max: 22, band: 5.5 },
    { min: 15, max: 18, band: 5.0 },
    { min: 13, max: 14, band: 4.5 },
    { min: 10, max: 12, band: 4.0 },
    { min: 7, max: 9, band: 3.5 },
    { min: 5, max: 6, band: 3.0 },
    { min: 4, max: 4, band: 2.5 },
    { min: 3, max: 3, band: 2.0 },
    { min: 2, max: 2, band: 1.5 },
    { min: 1, max: 1, band: 1.0 },
    { min: 0, max: 0, band: 0.0 },
  ],
};

// Bảng quy đổi tham chiếu cho đề Reading ngắn 13 câu (1 passage — khớp UC-04),
// quy chiếu theo tỷ lệ từ bảng Academic 40 câu (round(raw * 40 / 13)) để tránh 503 khi giao đề ngắn.
export const ACADEMIC_READING_13 = {
  id: "b4d5ca1e-0000-4000-8000-000000000013",
  orgId: null,
  code: "ielts_academic_reading_13",
  skill: "reading",
  totalQuestions: 13,
  isDefault: true,
  mapping: [
    { min: 13, max: 13, band: 9.0 },
    { min: 12, max: 12, band: 8.5 },
    { min: 11, max: 11, band: 7.5 },
    { min: 10, max: 10, band: 7.0 },
    { min: 9, max: 9, band: 6.5 },
    { min: 8, max: 8, band: 6.0 },
    { min: 7, max: 7, band: 5.5 },
    { min: 5, max: 6, band: 5.0 },
    { min: 4, max: 4, band: 4.0 },
    { min: 3, max: 3, band: 3.5 },
    { min: 2, max: 2, band: 3.0 },
    { min: 1, max: 1, band: 2.0 },
    { min: 0, max: 0, band: 0.0 },
  ],
};

export const DEFAULT_BAND_SCALES = [ACADEMIC_READING_40, ACADEMIC_READING_13];
