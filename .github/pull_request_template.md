**Use Case:** [UC-XX — Tên Use Case](https://github.com/vphamduy1709/EdTech-IELTS-SAT/blob/main/docs/requirements/use-case-specification.md)
**Task:** T-XXX | **Covers:** FR-..., NFR-..., TC-...
**Wireframe (nếu có UI):** T-013 (`<screen-id>` trong `docs/design/design-1/app/wireframe.html`)

### Acceptance Criteria (AC)
- [ ] **AC1-US-XXX-NN:** <chép tiêu chí cùng mã từ `docs/requirements/user-stories.md`>
- [ ] **AC2-US-XXX-NN:** <...>

### Tóm tắt thay đổi
- **Docs:** 
- **Backend:** 
- **Frontend:** 
- **Tests:** 

### Checklist trước khi merge
- [ ] Đã link đúng Use Case (`UC-xx`), Task (`T-xxx`), `FR-*`/`TC-*` và AC
- [ ] Backend/Frontend `lint`, `build`, `test:coverage` đều xanh
- [ ] Test đặt đúng thư mục UC / file US, mỗi test unit, integration có đúng 1 TC và AC của TC đó (hoặc `[TECH]`); `traceability.json` đã cập nhật `tests`, `ac`
- [ ] Đã chạy `node scripts/generate-ac-tc-table.mjs`; `node scripts/check-traceability.mjs` pass
- [ ] Đã đối chiếu UI thực tế với wireframe (nếu có thay đổi giao diện)
- [ ] Nếu có sửa BR / UC / US / `specs/*/spec.md`: đã ghi đủ 2 tầng History (ngay dưới mục bị sửa + bảng `## History` cuối file)
