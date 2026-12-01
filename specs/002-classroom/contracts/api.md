# Hợp đồng lớp học dùng cho T-016 và T-017

**Bản 0.2.0 ngày 30/11/2026 · Snapshot backend T-016 `9d5836c` / main `68716cf`.**

API-04–15 được mô tả tại [hợp đồng JSON](../../../docs/architecture/classroom-api-contract.md) và [OpenAPI](../../../docs/architecture/classroom-api.openapi.json). Cấu trúc đã đồng bộ sid, preview {classId,className,teacherName}, join {created,alreadyJoined,classId}, lịch có className trực tiếp và validation backend.

Các đề xuất CLS-C01–CLS-C08 cũ đã được đối chiếu code. Khoảng thiếu idempotency, phân trang API-15, no-store và ports được ghi riêng, không sửa baseline đã duyệt. Xem [nhật ký T-017](../../../docs/planning/t-017-updates.md).

Main `6e56c3c` bổ sung [OpenAPI chính thức v1.1](<../../../docs/architecture/Overall Design/API contract/03-api-contract-v1.1.openapi.yaml>). Snapshot 0.2.0 còn khác hợp đồng chính thức ở request/response CLS, cookie, archive và lịch; xem bảng đối chiếu trong hợp đồng JSON. PR T-017 mở draft để nhóm review, chưa được coi là đạt tuân thủ OpenAPI chính thức hoặc đủ điều kiện merge.
