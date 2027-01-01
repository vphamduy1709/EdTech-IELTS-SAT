<!-- File sinh tự động, không sửa tay. Chạy: node scripts/generate-ac-tc-table.mjs -->

# Bảng tra US → AC → TC → file test

Muốn biết một AC có những TC nào, tìm mã AC (ví dụ `AC3-US-CLS-01`) trong file này. Mỗi dòng là một TC; một AC có nhiều TC thì có nhiều dòng liền nhau.

Bảng được sinh từ [`user-stories.md`](../requirements/user-stories.md), [`testing-and-quality.md`](testing-and-quality.md) và [`traceability.json`](traceability.json). Sửa ở ba file đó rồi chạy `node scripts/generate-ac-tc-table.mjs`; CI báo lỗi nếu bảng bị cũ.

Hiện có 36 User Story, 111 AC có mã, 179 TC gắn AC và 33 TC chưa gắn hoặc không gắn AC (mục cuối).

## US-AUTH-01 – Đăng ký tài khoản theo vai trò

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-01 | Đăng ký hợp lệ | TC-001 | Đăng ký vai trò Teacher với email mới | Tạo tài khoản, tự đăng nhập, vào trang chủ Teacher | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts) |
| AC1-US-AUTH-01 | Đăng ký hợp lệ | TC-004 | Kiểm tra dữ liệu lưu trữ, log và thời hạn phiên | Không có mật khẩu dạng rõ; phiên hết hạn sau 24 giờ | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[grading-security.integration.test.ts](../../backend/src/modules/grading/__tests__/grading-security.integration.test.ts) |
| AC1-US-AUTH-01 | Đăng ký hợp lệ | TC-070 | Đăng ký vai trò Student | Tạo tài khoản, vào trang chủ Student | [UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |
| AC2-US-AUTH-01 | Thông tin đăng ký không hợp lệ | TC-071 | Email đã tồn tại, khác chữ hoa/thường | Từ chối, lỗi ở ô email, giữ các ô khác trừ mật khẩu | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |
| AC2-US-AUTH-01 | Thông tin đăng ký không hợp lệ | TC-072 | Mật khẩu 7 ký tự | Từ chối, lỗi ở ô mật khẩu | [US-AUTH-01-register.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-01-register.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |
| AC2-US-AUTH-01 | Thông tin đăng ký không hợp lệ | TC-073 | Bỏ trống ô bắt buộc | Lỗi ở từng ô, không gửi yêu cầu | [US-AUTH-01-register-form.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-01-register-form.test.tsx) |

## US-AUTH-02 – Đăng nhập, đăng xuất và hết hạn phiên 24 giờ

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-02 | Đăng nhập và đăng xuất | TC-002 | Đăng xuất rồi mở trang cần đăng nhập | Phiên kết thúc, về trang đăng nhập | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-02-login-logout.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.tsx) |
| AC1-US-AUTH-02 | Đăng nhập và đăng xuất | TC-074 | Đăng nhập đúng email và mật khẩu | Vào trang chủ đúng vai trò | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-02-login-logout.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.tsx) |
| AC2-US-AUTH-02 | Sai thông tin đăng nhập | TC-075 | Sai mật khẩu hoặc email không tồn tại | Cùng một thông báo lỗi chung | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-02-login-logout.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.tsx) |
| AC3-US-AUTH-02 | Phiên hết hạn sau 24 giờ | TC-003 | Gọi API khi phiên quá 24 giờ, đã thu hồi hoặc không có phiên | Bị từ chối (401) | [US-AUTH-02-login-logout.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-02-login-logout.test.ts)<br>[US-AUTH-02-classroom-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-02-classroom-session.test.ts) |
| AC3-US-AUTH-02 | Phiên hết hạn sau 24 giờ | TC-076 | Phiên hết hạn khi đang thi | Yêu cầu đăng nhập lại, bản nháp trên máy còn nguyên | [US-AUTH-02-session-expired-in-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-01-auth/US-AUTH-02-session-expired-in-exam.test.tsx)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC4-US-AUTH-02 | Đăng xuất khi còn bài chưa đồng bộ | TC-077 | Đăng xuất khi có mạng và còn thay đổi | Đồng bộ trước, rồi xóa bản nháp | [US-AUTH-02-logout-drafts.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-01-auth/US-AUTH-02-logout-drafts.test.tsx)<br>[logoutDrafts.test.ts](../../frontend/src/features/exam-room/__tests__/logoutDrafts.test.ts) |
| AC4-US-AUTH-02 | Đăng xuất khi còn bài chưa đồng bộ | TC-078 | Đồng bộ không được | Hỏi xác nhận; Hủy thì giữ bản nháp, Đồng ý thì đăng xuất và xóa | [US-AUTH-02-logout-drafts.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-01-auth/US-AUTH-02-logout-drafts.test.tsx) |

## US-AUTH-03 – Kiểm tra vai trò và quyền sở hữu tại server

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-03 | Student gọi API trái phép | TC-079 | Student gọi API chỉ dành cho Teacher | 403, không có dữ liệu | [US-AUTH-03-role-check.test.ts](../../backend/src/modules/auth/__tests__/UC-01-auth/US-AUTH-03-role-check.test.ts)<br>[US-AUTH-03-classroom-access.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts)<br>[US-AUTH-03-exam-access.test.ts](../../backend/src/modules/exam/__tests__/UC-01-auth/US-AUTH-03-exam-access.test.ts)<br>[US-AUTH-03-route-guard.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-03-route-guard.test.tsx) |
| AC1-US-AUTH-03 | Student gọi API trái phép | TC-080 | Student mở lớp, bài giao hoặc lượt làm không thuộc mình | 404, không có dữ liệu | [US-AUTH-03-assignment-access.test.ts](../../backend/src/modules/assignment/__tests__/UC-01-auth/US-AUTH-03-assignment-access.test.ts)<br>[US-AUTH-03-attempt-access.test.ts](../../backend/src/modules/attempt/__tests__/UC-01-auth/US-AUTH-03-attempt-access.test.ts)<br>[US-AUTH-03-sync-access.test.ts](../../backend/src/modules/attempt/__tests__/UC-01-auth/US-AUTH-03-sync-access.test.ts)<br>[US-AUTH-03-classroom-access.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts) |
| AC2-US-AUTH-03 | Teacher truy cập lớp của Teacher khác | TC-081 | Teacher khác sửa, lưu trữ hoặc đổi mã lớp | Bị từ chối | [US-AUTH-03-classroom-access.test.ts](../../backend/src/modules/classroom/__tests__/UC-01-auth/US-AUTH-03-classroom-access.test.ts) |
| AC2-US-AUTH-03 | Teacher truy cập lớp của Teacher khác | TC-082 | Teacher khác mở đề, bài giao, danh sách nộp hoặc chấm bài | Bị từ chối | [US-AUTH-03-assignment-access.test.ts](../../backend/src/modules/assignment/__tests__/UC-01-auth/US-AUTH-03-assignment-access.test.ts)<br>[US-AUTH-03-exam-access.test.ts](../../backend/src/modules/exam/__tests__/UC-01-auth/US-AUTH-03-exam-access.test.ts)<br>[US-AUTH-03-grading-access.test.ts](../../backend/src/modules/grading/__tests__/UC-01-auth/US-AUTH-03-grading-access.test.ts)<br>[US-AUTH-03-ai-access.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-01-auth/US-AUTH-03-ai-access.test.ts) |

## US-AUTH-04 – Xem trang giới thiệu rồi đăng ký hoặc đăng nhập

Use Case: UC-01

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-AUTH-04 | Mở form | TC-067 | Bấm Đăng nhập hoặc Tạo tài khoản | Form mở trên trang, con trỏ ở ô đầu | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC2-US-AUTH-04 | Đóng form | TC-083 | Đóng bằng nút, Esc hoặc Back | Vẫn ở trang giới thiệu | [UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts)<br>[US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC3-US-AUTH-04 | Chọn sẵn vai trò | TC-084 | Vào từ "Tạo tài khoản giáo viên" | Teacher được chọn sẵn | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC4-US-AUTH-04 | Giữ đường về phòng thi | TC-068 | Student hết phiên khi đang thi, chuyển qua lại giữa hai form, đóng rồi mở lại | Đường dẫn quay về đúng bài thi vẫn được giữ | [US-AUTH-04-return-to-exam.test.tsx](../../frontend/src/features/auth/__tests__/UC-01-auth/US-AUTH-04-return-to-exam.test.tsx)<br>[roleHome.test.ts](../../frontend/src/features/auth/__tests__/roleHome.test.ts)<br>[US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC5-US-AUTH-04 | Tính năng chưa có | TC-069 | Xem phần có ảnh của tính năng chưa có | Có nhãn "Sắp có" | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC6-US-AUTH-04 | Mở thẳng địa chỉ form | TC-085 | Mở thẳng địa chỉ đăng nhập hoặc đăng ký | Form hiện sẵn | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC7-US-AUTH-04 | Đã đăng nhập | TC-086 | Người đã đăng nhập mở trang giới thiệu | Về trang chủ theo vai trò | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC8-US-AUTH-04 | Không nhắc gợi ý AI khi đang tắt | TC-087 | Đọc toàn trang, kể cả tab ẩn | Không có nội dung gợi ý AI | [US-AUTH-04-landing-page.test.tsx](../../frontend/src/features/landing/__tests__/UC-01-auth/US-AUTH-04-landing-page.test.tsx) |
| AC9-US-AUTH-04 | Một tên sản phẩm | TC-088 | So tên ở trang giới thiệu và trong app | Cùng là "IELTS Prep" | [App.test.tsx](../../frontend/src/App.test.tsx) |
| AC10-US-AUTH-04 | Xem trên điện thoại | TC-089 | Mở ở 375 px, cuộn và đăng ký | Không cuộn ngang, bấm được mọi ô | [UC-01-auth.spec.ts](../../e2e/tests/UC-01-auth.spec.ts) |

## US-CLS-01 – Tạo, sửa và lưu trữ (Archive) lớp học

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-01 | Tạo và sửa lớp | TC-005 | Tạo lớp với đủ thông tin | Lớp có mã tham gia 6 ký tự | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[join-code.unit.test.ts](../../backend/src/modules/classroom/__tests__/join-code.unit.test.ts)<br>[US-CLS-01-class-pages.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-pages.test.tsx) |
| AC1-US-CLS-01 | Tạo và sửa lớp | TC-090 | Sửa mô tả và band mục tiêu | Lưu thông tin mới | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[US-CLS-01-class-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-form.test.tsx) |
| AC2-US-CLS-01 | Lưu trữ lớp | TC-091 | Lưu trữ lớp đã có bài nộp | Lớp ẩn với học sinh, mã hết hiệu lực, bài làm và kết quả cũ vẫn xem được | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts)<br>[US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts) |
| AC3-US-CLS-01 | Chặn lưu trữ khi còn bài mở | TC-092 | Lưu trữ khi còn lượt làm chưa đóng | Từ chối | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts)<br>[US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts) |
| AC3-US-CLS-01 | Chặn lưu trữ khi còn bài mở | TC-093 | Lưu trữ khi còn bài chưa qua deadline | Từ chối | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts) |
| AC4-US-CLS-01 | Lớp đã lưu trữ chỉ đọc | TC-094 | Sửa lớp đã lưu trữ | Từ chối | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[US-CLS-01-class-pages.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-pages.test.tsx) |
| AC4-US-CLS-01 | Lớp đã lưu trữ chỉ đọc | TC-095 | Tạo buổi học cho lớp đã lưu trữ | Từ chối | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts) |
| AC4-US-CLS-01 | Lớp đã lưu trữ chỉ đọc | TC-273 | Bắt đầu làm bài khi lớp đã lưu trữ | Từ chối, không tạo lượt làm | [US-CLS-01-archived-class.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-01-archived-class.test.ts) |
| AC5-US-CLS-01 | Dữ liệu lớp không hợp lệ | TC-096 | Bỏ trống tên hoặc nhập band 6.3 | Lỗi tại ô, giữ dữ liệu đã nhập | [US-CLS-01-manage-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-01-manage-class.test.ts)<br>[US-CLS-01-class-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-01-class-form.test.tsx) |

## US-CLS-02 – Quản lý và tạo lại mã tham gia 6 ký tự

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-02 | Tạo lại mã tham gia | TC-097 | Tạo mã mới | Mã mới khác mã cũ, học sinh cũ vẫn ở trong lớp | [US-CLS-02-regenerate-code.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-02-regenerate-code.test.ts)<br>[UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts)<br>[US-CLS-02-regenerate-code.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-02-regenerate-code.test.tsx) |

## US-CLS-03 – Tham gia nhiều lớp bằng mã 6 ký tự

Use Case: UC-03

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-03 | Tham gia lớp hợp lệ | TC-006 | Nhập mã đúng, xem tên lớp và giáo viên, xác nhận | Vào lớp | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts)<br>[US-CLS-03-join-class.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.tsx) |
| AC1-US-CLS-03 | Tham gia lớp hợp lệ | TC-098 | Đang học một lớp, tham gia lớp thứ hai | Thấy cả hai lớp | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts) |
| AC1-US-CLS-03 | Tham gia lớp hợp lệ | TC-099 | Từng bị xóa khỏi lớp, nhập lại mã hợp lệ | Ghi danh cũ được kích hoạt lại | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts) |
| AC2-US-CLS-03 | Mã sai hoặc đã đổi | TC-100 | Nhập mã không tồn tại | Báo mã không hợp lệ, không ghi danh | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[US-CLS-03-join-class.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.tsx) |
| AC2-US-CLS-03 | Mã sai hoặc đã đổi | TC-101 | Nhập mã cũ đã bị thay | Báo mã không hợp lệ, không ghi danh | [UC-03-join-class.spec.ts](../../e2e/tests/UC-03-join-class.spec.ts) |
| AC3-US-CLS-03 | Đã ở trong lớp | TC-102 | Nhập lại mã của lớp đang học | Mở trang lớp, không tạo ghi danh thứ hai | [US-CLS-03-join-class.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.ts)<br>[US-CLS-03-join-class.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-03-join-class.test.tsx) |

## US-CLS-04 – Xem danh sách học sinh và xóa học sinh khỏi lớp

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-04 | Xóa học sinh khỏi lớp | TC-103 | Xóa Student B và xác nhận | B không còn trong danh sách | [US-CLS-04-enrollment-race.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-04-enrollment-race.test.ts)<br>[US-CLS-04-remove-student.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.ts)<br>[US-CLS-04-remove-student.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.tsx) |
| AC1-US-CLS-04 | Xóa học sinh khỏi lớp | TC-104 | Student B mở lại lớp đã bị xóa | Không còn thấy lớp, bài và lịch | [US-CLS-04-remove-student.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.ts) |
| AC1-US-CLS-04 | Xóa học sinh khỏi lớp | TC-105 | Teacher xem danh sách nộp sau khi xóa | Vẫn còn điểm và bài cũ của B | [US-CLS-04-submission-history.test.ts](../../backend/src/modules/assignment/__tests__/UC-02-manage-class/US-CLS-04-submission-history.test.ts) |
| AC2-US-CLS-04 | Chặn xóa khi đang thi | TC-106 | Xóa học sinh có bài đang làm | Từ chối, danh sách giữ nguyên | [US-CLS-04-enrollment-race.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-04-enrollment-race.test.ts)<br>[US-CLS-04-open-attempt-guard.test.ts](../../backend/src/modules/attempt/__tests__/UC-02-manage-class/US-CLS-04-open-attempt-guard.test.ts)<br>[US-CLS-04-remove-student.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.ts)<br>[US-CLS-04-remove-student.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-04-remove-student.test.tsx) |

## US-CLS-05 – Tạo lịch buổi học kèm link phòng học trực tuyến

Use Case: UC-02

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-05 | Tạo buổi học hợp lệ | TC-107 | Tạo buổi 19:00–21:00 với link Meet | Buổi học hiện trong lịch lớp | [US-CLS-05-create-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-05-create-session.test.ts)<br>[US-CLS-05-class-schedule.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-05-class-schedule.test.tsx) |
| AC2-US-CLS-05 | Dữ liệu buổi học không hợp lệ | TC-007 | Giờ kết thúc không sau giờ bắt đầu | Không lưu, lỗi ở ô giờ kết thúc | [US-CLS-05-create-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-05-create-session.test.ts)<br>[UC-02-class-sessions.spec.ts](../../e2e/tests/UC-02-class-sessions.spec.ts)<br>[US-CLS-05-session-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-05-session-form.test.tsx) |
| AC2-US-CLS-05 | Dữ liệu buổi học không hợp lệ | TC-108 | Link không phải URL hợp lệ | Không lưu, lỗi ở ô link | [US-CLS-05-create-session.test.ts](../../backend/src/modules/classroom/__tests__/UC-02-manage-class/US-CLS-05-create-session.test.ts)<br>[US-CLS-05-session-form.test.tsx](../../frontend/src/features/classroom/__tests__/UC-02-manage-class/US-CLS-05-session-form.test.tsx) |

## US-CLS-06 – Xem lịch buổi học sắp tới và mở link phòng học

Use Case: UC-03

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-CLS-06 | Xem lịch đa lớp | TC-109 | Student học 2 lớp mở Lịch học | Thấy buổi của cả hai lớp theo thứ tự thời gian, không thấy lớp khác | [US-CLS-06-upcoming-sessions.test.ts](../../backend/src/modules/classroom/__tests__/UC-03-join-class/US-CLS-06-upcoming-sessions.test.ts)<br>[UC-02-class-sessions.spec.ts](../../e2e/tests/UC-02-class-sessions.spec.ts)<br>[US-CLS-06-schedule-page.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-06-schedule-page.test.tsx)<br>[US-CLS-06-upcoming-sessions.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-06-upcoming-sessions.test.tsx) |
| AC1-US-CLS-06 | Xem lịch đa lớp | TC-110 | Bấm link phòng học | Mở đúng link Meet/Zoom | [UC-02-class-sessions.spec.ts](../../e2e/tests/UC-02-class-sessions.spec.ts)<br>[US-CLS-06-upcoming-sessions.test.tsx](../../frontend/src/features/classroom/__tests__/UC-03-join-class/US-CLS-06-upcoming-sessions.test.tsx) |

## US-EXM-01 – Tạo đề Reading với 1–3 passage và nhóm câu hỏi

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-01 | Dán passage và tạo nhóm câu | TC-114 | Tạo đề, dán passage nhiều đoạn và thêm nhóm câu | Giữ ngắt dòng, đúng thứ tự | [US-EXM-01-reading-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-01-reading-exam.test.ts) |
| AC2-US-EXM-01 | Quá 3 passage | TC-115 | Thêm passage thứ 4 | Không cho thêm, dữ liệu đã nhập giữ nguyên | [US-EXM-01-reading-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-01-reading-exam.test.ts)<br>[US-EXM-01-passage-limit.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-01-passage-limit.test.tsx) |

## US-EXM-02 – Soạn câu hỏi Reading với form động theo 3 dạng câu

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-02 | Form đổi theo dạng câu (Scenario SRS) | TC-008 | Chọn TFNG/YNNG | Hiện nhận định, biến thể và 3 đáp án | [UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx) |
| AC1-US-EXM-02 | Form đổi theo dạng câu (Scenario SRS) | TC-116 | Soạn Multiple Choice | Hiện các lựa chọn và một đáp án đúng | [US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx) |
| AC1-US-EXM-02 | Form đổi theo dạng câu (Scenario SRS) | TC-117 | Soạn câu Điền từ | Hiện chỗ trống, giới hạn từ và danh sách đáp án | [US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx) |
| AC2-US-EXM-02 | Kế thừa dạng câu và cảnh báo đổi dạng | TC-118 | Thêm câu sau câu TFNG | Câu mới mặc định là TFNG | [UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |
| AC2-US-EXM-02 | Kế thừa dạng câu và cảnh báo đổi dạng | TC-119 | Đổi dạng câu đã có dữ liệu | Hỏi xác nhận; Hủy thì giữ nguyên, Đồng ý thì xóa trường không hợp | [US-EXM-02-question-form.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-02-question-form.test.tsx)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |

## US-EXM-03 – Thêm, xóa, sắp xếp câu/nhóm câu và đánh số liên tục

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-03 | Tự đánh lại số thứ tự câu | TC-011 | Thêm, xóa, đổi thứ tự câu và nhóm câu | Số thứ tự câu đánh lại liên tục trong toàn đề | [US-EXM-03-question-numbering.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-03-question-numbering.test.ts) |
| AC1-US-EXM-03 | Tự đánh lại số thứ tự câu | TC-120 | Thêm câu, đổi thứ tự câu và nhóm câu qua nhiều passage | Số câu liên tục toàn đề | [US-EXM-03-question-numbering.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-03-question-numbering.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts)<br>[US-EXM-03-question-order.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-03-question-order.test.tsx)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |

## US-EXM-04 – Tạo đề Writing Task 2 kèm giới hạn số từ tối thiểu

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-04 | Tạo đề Writing Task 2 | TC-009 | Không nhập số từ tối thiểu | Lưu 250 | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-04-writing-task-2.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.tsx) |
| AC1-US-EXM-04 | Tạo đề Writing Task 2 | TC-121 | Đổi số từ tối thiểu thành 300 | Lưu 300 | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts) |
| AC2-US-EXM-04 | Đề bài rỗng | TC-122 | Xuất bản khi đề bài rỗng | Từ chối, giữ Nháp | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-04-writing-task-2.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.tsx) |
| AC3-US-EXM-04 | Số từ tối thiểu không hợp lệ | TC-123 | Nhập số từ tối thiểu bằng 0 | Từ chối, lỗi tại ô | [US-EXM-04-writing-task-2.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.ts)<br>[US-EXM-04-writing-task-2.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-04-writing-task-2.test.tsx) |

## US-EXM-05 – Lưu nháp, kiểm tra khi xuất bản và khóa sửa đáp án đề đã giao

Use Case: UC-04

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-010 | Câu 9 thiếu đáp án | Giữ Nháp, đánh dấu và cuộn tới câu 9 | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx)<br>[examDraft.test.ts](../../frontend/src/features/exam/__tests__/examDraft.test.ts) |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-124 | Thiếu trường bắt buộc theo dạng câu (thiếu lựa chọn, thiếu chỗ trống) | Liệt kê đủ lỗi | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts) |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-125 | Đề không có passage, nhóm câu hoặc câu hỏi | Từ chối | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts) |
| AC1-US-EXM-05 | Không xuất bản được đề thiếu đáp án (Scenario SRS) | TC-126 | Đáp án Điền từ vượt giới hạn số từ | Từ chối | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts) |
| AC2-US-EXM-05 | Lưu nháp đề chưa đủ | TC-127 | Lưu nháp khi còn thiếu đáp án | Lưu được, giữ Nháp | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts) |
| AC3-US-EXM-05 | Khóa sửa sau khi giao | TC-128 | Sửa nội dung hoặc đáp án đề Reading đã giao | Từ chối, chỉ sửa được tiêu đề | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx) |
| AC3-US-EXM-05 | Khóa sửa sau khi giao | TC-129 | Sửa đề Writing đã giao | Từ chối, chỉ sửa được tiêu đề | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts) |
| AC4-US-EXM-05 | Xuất bản thành công | TC-130 | Xuất bản đề Reading đủ dữ liệu | Chuyển sang Đã xuất bản | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx) |
| AC4-US-EXM-05 | Xuất bản thành công | TC-131 | Xuất bản đề Writing có đề bài | Chuyển sang Đã xuất bản | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[UC-04-author-exam.spec.ts](../../e2e/tests/UC-04-author-exam.spec.ts) |
| AC5-US-EXM-05 | Sửa đề đã xuất bản nhưng chưa giao | TC-132 | Lưu nội dung mới của đề đã xuất bản chưa giao | Hỏi xác nhận, đề quay về Nháp | [US-EXM-05-publish-exam.test.ts](../../backend/src/modules/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.ts)<br>[US-EXM-05-publish-exam.test.tsx](../../frontend/src/features/exam/__tests__/UC-04-author-exam/US-EXM-05-publish-exam.test.tsx) |

## US-ASG-01 – Giao đề đã xuất bản cho lớp với lịch mở và deadline

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-01 | Giao bài hợp lệ | TC-012 | Giao đề đã xuất bản với lịch hợp lệ | Tạo bài, học sinh của lớp thấy bài | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts)<br>[UC-05-assign-exam.spec.ts](../../e2e/tests/UC-05-assign-exam.spec.ts) |
| AC2-US-ASG-01 | Chặn đề Nháp hoặc sai thời gian | TC-144 | Giao đề Nháp | Từ chối, nhắc xuất bản trước | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts) |
| AC2-US-ASG-01 | Chặn đề Nháp hoặc sai thời gian | TC-145 | Deadline không sau giờ mở | Từ chối, lỗi ở ô deadline | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts)<br>[US-ASG-01-assign-exam.test.tsx](../../frontend/src/features/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.tsx)<br>[assignment.form.test.ts](../../frontend/src/features/assignment/__tests__/assignment.form.test.ts) |
| AC2-US-ASG-01 | Chặn đề Nháp hoặc sai thời gian | TC-146 | Thời lượng bằng 0 hoặc không phải số nguyên | Từ chối, lỗi ở ô thời lượng | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts)<br>[assignment.form.test.ts](../../frontend/src/features/assignment/__tests__/assignment.form.test.ts) |
| AC3-US-ASG-01 | Chưa có bảng band đúng số câu | TC-147 | Giao đề Reading không có bảng band phù hợp | Từ chối, đề không bị khóa | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts) |
| AC4-US-ASG-01 | Lớp đã lưu trữ | TC-148 | Giao bài cho lớp đã lưu trữ | Từ chối | [US-ASG-01-assign-exam.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-01-assign-exam.test.ts) |

## US-ASG-02 – Đóng/mở cổng làm bài tự động theo khoảng

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-02 | Cổng đóng ngoài khung giờ (Scenario UC-05) | TC-149 | Bắt đầu trước giờ mở | Từ chối, không tạo lượt làm | [US-ASG-02-start-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-05-assign-exam/US-ASG-02-start-window.test.ts) |
| AC1-US-ASG-02 | Cổng đóng ngoài khung giờ (Scenario UC-05) | TC-150 | Bắt đầu lúc 22:01 khi deadline 22:00 | Từ chối, không tạo lượt làm | [US-ASG-02-start-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-05-assign-exam/US-ASG-02-start-window.test.ts)<br>[US-ASG-02-open-gate.test.tsx](../../frontend/src/features/assignment/__tests__/UC-05-assign-exam/US-ASG-02-open-gate.test.tsx) |
| AC2-US-ASG-02 | Học sinh vào lớp muộn | TC-151 | Vào lớp sau khi bài đã giao, còn hạn | Thấy bài Đang mở và bắt đầu được | [US-ASG-02-open-gate.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-02-open-gate.test.ts) |

## US-ASG-03 – Xem danh sách bài được giao kèm 5 trạng thái

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-03 | Hiển thị đúng 5 trạng thái | TC-013 | Học sinh xem danh sách bài được giao ở các thời điểm khác nhau | Hiển thị đúng 5 trạng thái | [US-ASG-03-assignment-status.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-03-assignment-status.test.ts)<br>[UC-05-assign-exam.spec.ts](../../e2e/tests/UC-05-assign-exam.spec.ts) |
| AC1-US-ASG-03 | Hiển thị đúng 5 trạng thái | TC-152 | Xem bài đúng lúc mở và đúng lúc deadline | Vẫn là Đang mở | [US-ASG-03-assignment-status.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-03-assignment-status.test.ts) |

## US-ASG-04 – Theo dõi danh sách nộp bài của từng bài được giao

Use Case: UC-05

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-ASG-04 | Bảng theo dõi nộp bài | TC-014 | Xem danh sách nộp của lớp | Đủ học sinh, thời điểm nộp, band và ai chưa nộp | [US-ASG-04-submission-list.test.ts](../../backend/src/modules/assignment/__tests__/UC-05-assign-exam/US-ASG-04-submission-list.test.ts)<br>[UC-05-assign-exam.spec.ts](../../e2e/tests/UC-05-assign-exam.spec.ts)<br>[US-ASG-04-submission-list.test.tsx](../../frontend/src/features/assignment/__tests__/UC-05-assign-exam/US-ASG-04-submission-list.test.tsx) |

## US-TAKE-01 – Bắt đầu Attempt với thời điểm kết thúc do server xác định và ẩn đáp án

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-01 | Chặn bởi deadline (Scenario UC-05) | TC-153 | Bắt đầu 21:30, 60 phút, deadline 22:00 | Kết thúc 22:00 | [US-TAKE-01-end-time.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-end-time.test.ts)<br>[US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC1-US-TAKE-01 | Chặn bởi deadline (Scenario UC-05) | TC-154 | Bắt đầu khi còn xa deadline | Kết thúc sau đúng thời lượng | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC1-US-TAKE-01 | Chặn bởi deadline (Scenario UC-05) | TC-155 | Đọc dữ liệu đề trả về khi bắt đầu | Không có đáp án | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC2-US-TAKE-01 | Chống đổi giờ thiết bị (Scenario SRS) | TC-015 | Lùi giờ máy 30 phút, gửi lúc 10:41 | Thay đổi sau 10:40 bị từ chối | [US-TAKE-01-end-time.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-end-time.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC3-US-TAKE-01 | Phòng thi hiển thị đề và đồng hồ | TC-156 | Mở phòng thi Reading | Hiện đúng passage và dạng câu | [liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC3-US-TAKE-01 | Phòng thi hiển thị đề và đồng hồ | TC-157 | Mở phòng thi Writing | Hiện đề bài và ô soạn thảo | [liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC3-US-TAKE-01 | Phòng thi hiển thị đề và đồng hồ | TC-158 | Đổi giờ máy khi đang thi | Đồng hồ vẫn theo giờ server | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx)<br>[liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC4-US-TAKE-01 | Lượt làm đã hết giờ hoặc đã đóng | TC-159 | Bắt đầu lại khi lượt đã hết giờ | Từ chối, không tạo lượt mới | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC4-US-TAKE-01 | Lượt làm đã hết giờ hoặc đã đóng | TC-160 | Bắt đầu lại khi bài đã nộp | Từ chối, không tạo lượt mới | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC5-US-TAKE-01 | Phiên đăng nhập không đủ thời gian | TC-161 | Phiên còn ngắn hơn thời lượng + 30 giây | Yêu cầu đăng nhập lại, chưa tạo lượt | [US-TAKE-01-start-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-01-start-attempt.test.ts) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-162 | Mở phòng thi khi bài chưa mở hoặc đã quá hạn | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-163 | Mở phòng thi khi bài đã nộp hoặc đã đóng | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-164 | Mở phòng thi khi lượt làm đã hết giờ | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-165 | Mở phòng thi khi lớp đã lưu trữ | Về trang bài, báo đúng lý do | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC6-US-TAKE-01 | Thông báo khi không vào được | TC-166 | Mở phòng thi khi cần đăng nhập lại | Nút đổi thành Đăng nhập lại | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |
| AC7-US-TAKE-01 | Không kết nối được máy chủ | TC-167 | Máy chủ lỗi khi mở phòng thi, bấm Thử lại | Vào được, không tạo lượt thứ hai | [US-TAKE-01-open-live-exam.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-01-open-live-exam.test.tsx) |

## US-TAKE-02 – Làm bài Reading trên giao diện chia đôi và thanh điều hướng câu

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-02 | Bố cục IELTS Reading on Computer | TC-016 | Kéo thanh chia và cuộn từng bên | Độ rộng đổi, hai bên cuộn độc lập | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts) |
| AC1-US-TAKE-02 | Bố cục IELTS Reading on Computer | TC-024 | So bố cục phòng thi với ảnh chụp tham chiếu IELTS on Computer | Thanh trên có tên thí sinh và đồng hồ, điều hướng câu ở dưới, font không chân | Chưa có test |
| AC2-US-TAKE-02 | Ba trạng thái câu | TC-168 | Trả lời câu 1, đánh dấu câu 2, bỏ trống câu 3 | Ba trạng thái khác nhau | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[US-TAKE-02-reading-room.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-02-reading-room.test.tsx) |
| AC2-US-TAKE-02 | Ba trạng thái câu | TC-169 | Bấm số câu trên thanh điều hướng | Nhảy tới đúng câu | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[US-TAKE-02-reading-room.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-02-reading-room.test.tsx) |

## US-TAKE-03 – Làm bài Writing Task 2 với đề bài chia đôi và bộ đếm từ

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-03 | Bộ đếm từ thời gian thực | TC-018 | Gõ bài Writing | Bộ đếm từ cập nhật theo thời gian thực | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts)<br>[US-TAKE-03-writing-room.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-03-writing-room.test.tsx) |

## US-TAKE-04 – Theo dõi đồng hồ đếm ngược và cảnh báo 5 phút cuối

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-04 | Cảnh báo 5 phút cuối | TC-017 | Thời gian còn từ 5 phút trở xuống | Đồng hồ đổi màu cảnh báo | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-04-countdown.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-04-countdown.test.tsx) |
| AC1-US-TAKE-04 | Cảnh báo 5 phút cuối | TC-170 | Đếm tới hết giờ | Dừng ở 00:00 | [US-TAKE-04-countdown.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-04-countdown.test.tsx) |

## US-TAKE-05 – Tự lưu câu trả lời cục bộ, làm bài khi mất mạng và tự đồng bộ

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-05 | Tự lưu trực tuyến (NFR-REL-01) | TC-019 | Trả lời 5 câu | Sau 1 giây bản lưu trên thiết bị có đủ 5 câu, sau 10 giây server có đủ 5 câu | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-05-live-sync.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-live-sync.test.tsx)<br>[US-TAKE-05-mock-room-autosave.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-mock-room-autosave.test.tsx)<br>[localDraftStore.test.ts](../../frontend/src/features/exam-room/__tests__/localDraftStore.test.ts)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC2-US-TAKE-05 | Làm bài khi mất mạng (NFR-REL-02) | TC-020 | Giả lập mất mạng, trả lời câu 6 đến 10 | Hiện thanh offline; trong 10 giây sau khi có mạng server có đủ các câu | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-05-mock-room-autosave.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-mock-room-autosave.test.tsx)<br>[US-TAKE-05-offline-banner.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-offline-banner.test.tsx)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC3-US-TAKE-05 | Từ chối riêng câu không hợp lệ | TC-171 | Một câu sửa sau giờ kết thúc trong lô hợp lệ | Chỉ câu đó bị từ chối | [attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC3-US-TAKE-05 | Từ chối riêng câu không hợp lệ | TC-172 | Một câu sai dạng đáp án trong lô hợp lệ | Chỉ câu đó bị từ chối | [US-TAKE-05-sync-answers.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-05-sync-answers.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC3-US-TAKE-05 | Từ chối riêng câu không hợp lệ | TC-173 | Một câu của lượt làm khác trong lô hợp lệ | Chỉ câu đó bị từ chối | [attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC4-US-TAKE-05 | Chỉ báo đã lưu khi lưu xong | TC-174 | Gửi một lô câu trả lời | Xác nhận sau khi lưu, đúng thứ tự, không có đáp án | [US-TAKE-05-sync-answers.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-05-sync-answers.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC5-US-TAKE-05 | Gửi lại không ghi trùng | TC-175 | Gửi lại đúng nội dung đã lưu | Không ghi lần hai, trả kết quả cũ | [US-TAKE-05-sync-answers.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-05-sync-answers.test.ts) |
| AC6-US-TAKE-05 | Xin giữ dữ liệu trên máy | TC-176 | Trình duyệt đồng ý giữ dữ liệu | Vào thi bình thường | [US-TAKE-05-persistent-storage.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-persistent-storage.test.tsx) |
| AC6-US-TAKE-05 | Xin giữ dữ liệu trên máy | TC-177 | Trình duyệt từ chối | Vẫn làm bài bình thường | [US-TAKE-05-persistent-storage.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-persistent-storage.test.tsx) |
| AC7-US-TAKE-05 | Offline khi còn dưới 5 phút | TC-178 | Mất mạng khi còn dưới 5 phút | Cảnh báo cần kết nối lại trước khi hết giờ | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-05-live-sync.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-live-sync.test.tsx) |
| AC8-US-TAKE-05 | Không lưu được trên máy | TC-179 | Ghi vào bộ nhớ trình duyệt lỗi | Cảnh báo trên thanh đầu trang, tự hết khi lưu lại được | [US-TAKE-05-mock-room-autosave.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-05-mock-room-autosave.test.tsx) |

## US-TAKE-06 – Đồng bộ trước khi rời trang và khôi phục Attempt còn hạn

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-06 | Khôi phục sau khi tải lại trang (Scenario SRS) | TC-021 | Tải lại trang hoặc mở trên máy khác khi Attempt còn hạn | Cố gắng đồng bộ trước khi tải lại; khôi phục đầy đủ câu trả lời (bản cập nhật sau cùng thắng) và đồng hồ giữ nguyên thời gian còn lại theo giờ server (lệch ≤ 2 giây) | [US-TAKE-06-resume-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-06-resume-attempt.test.ts)<br>[UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-06-restore-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-06-restore-attempt.test.tsx)<br>[liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts)<br>[syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC1-US-TAKE-06 | Khôi phục sau khi tải lại trang (Scenario SRS) | TC-180 | Rời trang khi còn thay đổi chưa gửi | Cố đồng bộ trước khi đóng | [syncQueue.test.ts](../../frontend/src/features/exam-room/__tests__/syncQueue.test.ts) |
| AC2-US-TAKE-06 | Mở lại trên thiết bị khác | TC-181 | Đăng nhập máy B khi còn hạn | Đúng lượt đang làm, đủ câu đã đồng bộ | [US-TAKE-06-resume-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-06-resume-attempt.test.ts) |
| AC3-US-TAKE-06 | Bản cập nhật sau cùng thắng | TC-182 | Bản cũ tới server sau bản mới | Giữ bản mới | [US-TAKE-06-last-writer-wins.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-06-last-writer-wins.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC4-US-TAKE-06 | Hiện bản mới từ thiết bị khác | TC-183 | Máy khác đã lưu bản mới hơn | Màn hình hiện bản mới | [US-TAKE-06-restore-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-06-restore-attempt.test.tsx)<br>[localDraftStore.test.ts](../../frontend/src/features/exam-room/__tests__/localDraftStore.test.ts) |
| AC4-US-TAKE-06 | Hiện bản mới từ thiết bị khác | TC-184 | Có bản mới cho câu đang gõ dở | Không ghi đè câu đang gõ | [US-TAKE-06-restore-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-06-restore-attempt.test.tsx) |

## US-TAKE-07 – Nộp bài chủ động kèm hộp thoại xác nhận câu chưa làm / số từ

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-07 | Xác nhận nộp bài Reading và Writing | TC-022 | Bấm Nộp bài khi còn câu chưa trả lời | Hộp thoại hiện số câu chưa trả lời; xác nhận thì bài được nộp | [UC-06-live-room.spec.ts](../../e2e/tests/UC-06-live-room.spec.ts)<br>[US-TAKE-07-mock-submit.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-mock-submit.test.tsx) |
| AC1-US-TAKE-07 | Xác nhận nộp bài Reading và Writing | TC-185 | Nộp Writing 190/250 từ | Hộp thoại nêu 190/250 từ | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts) |
| AC1-US-TAKE-07 | Xác nhận nộp bài Reading và Writing | TC-186 | Bấm Quay lại làm tiếp | Chưa nộp, tiếp tục làm được | [UC-06-mock-room.spec.ts](../../e2e/tests/UC-06-mock-room.spec.ts) |
| AC2-US-TAKE-07 | Nộp trọn vẹn | TC-187 | Nộp Reading khi còn thay đổi chưa đồng bộ | Lưu đủ, có kết quả ngay | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[US-TAKE-07-submit-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.tsx) |
| AC2-US-TAKE-07 | Nộp trọn vẹn | TC-188 | Nộp Writing | Lưu đủ, chờ chấm | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts) |
| AC3-US-TAKE-07 | Nộp lại không tạo kết quả khác | TC-189 | Gửi lại yêu cầu nộp | Trả kết quả đã lưu, không chấm lần hai | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[liveSession.test.ts](../../frontend/src/features/exam-room/__tests__/liveSession.test.ts) |
| AC4-US-TAKE-07 | Vẫn nhận bài chưa đủ | TC-190 | Nộp Writing thiếu từ | Nhận bài, server tự đếm lại số từ | [US-TAKE-07-submit-attempt.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.ts)<br>[attempt.sync.unit.test.ts](../../backend/src/modules/attempt/__tests__/attempt.sync.unit.test.ts) |
| AC4-US-TAKE-07 | Vẫn nhận bài chưa đủ | TC-191 | Nộp Reading còn câu trống | Nhận bài, câu trống tính sai | [US-TAKE-07-blank-answers.test.ts](../../backend/src/modules/grading/__tests__/UC-06-take-exam/US-TAKE-07-blank-answers.test.ts) |
| AC5-US-TAKE-07 | Dọn bản nháp sau khi nộp | TC-192 | Nộp thành công | Xóa bản nháp trên máy, có đường dẫn về trang bài | [US-TAKE-07-submit-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.tsx) |
| AC6-US-TAKE-07 | Nộp khi không tới được máy chủ | TC-193 | Xác nhận nộp khi mất kết nối | Hộp thoại còn mở, có nút thử lại, bài còn nguyên | [US-TAKE-07-submit-attempt.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-07-submit-attempt.test.tsx) |

## US-TAKE-08 – Tự động nộp khi hết giờ và tự đóng sau 30 giây ân hạn

Use Case: UC-06

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-TAKE-08 | Tự đóng khi đã đóng trình duyệt (Scenario UC-06) | TC-023 | Đồng bộ cuối 10:35, tắt trình duyệt 10:36 | 10:40:30 đóng bằng bản 10:35 và chấm Reading | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts)<br>[US-TAKE-08-reading-auto-close.test.ts](../../backend/src/modules/grading/__tests__/UC-06-take-exam/US-TAKE-08-reading-auto-close.test.ts) |
| AC2-US-TAKE-08 | Nộp trong 30 giây ân hạn | TC-194 | Gói nộp tới lúc 10:40:20 | Nhận, chỉ tính câu sửa trước 10:40:00 | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts)<br>[US-TAKE-08-grace-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-grace-window.test.ts) |
| AC3-US-TAKE-08 | Từ chối sau ân hạn | TC-195 | Gửi câu trả lời sau 10:40:30 | Từ chối cả lô | [US-TAKE-08-grace-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-grace-window.test.ts) |
| AC3-US-TAKE-08 | Từ chối sau ân hạn | TC-196 | Gửi câu trả lời khi bài đã nộp | Từ chối cả lô | [US-TAKE-08-grace-window.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-grace-window.test.ts) |
| AC4-US-TAKE-08 | Student nộp cùng lúc hệ thống tự đóng | TC-197 | Nộp và tự đóng chạy đồng thời | Chỉ một bên hoàn tất, chấm một lần | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts) |
| AC5-US-TAKE-08 | Nhiều máy chủ cùng quét | TC-198 | Nhiều tiến trình tự đóng gặp một bài | Bài đóng đúng một lần | [US-TAKE-08-auto-close.test.ts](../../backend/src/modules/attempt/__tests__/UC-06-take-exam/US-TAKE-08-auto-close.test.ts) |
| AC6-US-TAKE-08 | Màn hình tự nộp khi hết giờ | TC-199 | Đồng hồ về 0 khi còn mạng | Khóa sửa và tự nộp | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |
| AC6-US-TAKE-08 | Màn hình tự nộp khi hết giờ | TC-200 | Tự nộp lỗi trong ân hạn | Tự thử lại tới khi được | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |
| AC6-US-TAKE-08 | Màn hình tự nộp khi hết giờ | TC-201 | Quá ân hạn vẫn chưa nộp được | Hiện màn "Đã hết giờ" | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |
| AC7-US-TAKE-08 | Bài đã đóng ở nơi khác | TC-202 | Bài đã nộp từ máy khác | Hiện màn đã đóng, xóa bản nháp trên máy | [US-TAKE-08-time-up.test.tsx](../../frontend/src/features/exam-room/__tests__/UC-06-take-exam/US-TAKE-08-time-up.test.tsx) |

## US-GRD-01 – Tự động chấm bài Reading và quy đổi band ngay khi nộp

Use Case: UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-025 | Chấm Multiple Choice và TFNG/YNNG | Đúng khi khớp đáp án | [US-GRD-01-reading-score.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-01-reading-score.test.ts)<br>[reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-203 | Câu Điền từ khác hoa/thường, thừa khoảng trắng | Tính đúng | [reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-204 | Câu trống hoặc vượt giới hạn từ | Tính sai | [reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC1-US-GRD-01 | Chấm tự động 3 dạng câu Reading | TC-205 | Quy đổi số câu đúng theo bảng band 40 câu và 13 câu | Đúng band | [exam.unit.test.ts](../../backend/src/modules/exam/__tests__/exam.unit.test.ts)<br>[reading-scorer.unit.test.ts](../../backend/src/modules/grading/__tests__/reading-scorer.unit.test.ts) |
| AC2-US-GRD-01 | Không chấm hai lần | TC-206 | Gửi lại yêu cầu nộp bài đã có kết quả | Kết quả giữ nguyên | [US-GRD-01-reading-score.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-01-reading-score.test.ts) |

## US-GRD-02 – Xem kết quả và đáp án từng câu Reading ngay sau khi nộp bài (`CR-11`)

Use Case: UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-02 | Xem đáp án Reading ngay sau khi nộp — Scenario UC-08, CR-11 | TC-026 | Nộp trước deadline rồi mở kết quả | Thấy số câu đúng, band, đúng/sai và đáp án | [US-GRD-02-result-security.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-02-result-security.test.ts)<br>[UC-08-view-result.spec.ts](../../e2e/tests/UC-08-view-result.spec.ts)<br>[US-GRD-02-result-page.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-page.test.tsx)<br>[US-GRD-02-result-route.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-route.test.tsx) |
| AC1-US-GRD-02 | Xem đáp án Reading ngay sau khi nộp — Scenario UC-08, CR-11 | TC-207 | Mở kết quả từ danh sách bài đã nộp | Vào đúng bài | [US-GRD-02-result-route.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-route.test.tsx) |
| AC2-US-GRD-02 | Chặn khi đang làm hoặc không phải chủ bài | TC-208 | Gọi kết quả khi đang làm bài | Từ chối, không lộ đáp án | [US-GRD-02-result-security.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-02-result-security.test.ts)<br>[UC-08-view-result.spec.ts](../../e2e/tests/UC-08-view-result.spec.ts)<br>[US-GRD-02-result-page.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-page.test.tsx) |
| AC2-US-GRD-02 | Chặn khi đang làm hoặc không phải chủ bài | TC-209 | Student khác, Teacher hoặc người chưa đăng nhập mở kết quả | Từ chối | [US-GRD-02-result-security.test.ts](../../backend/src/modules/grading/__tests__/UC-08-view-result/US-GRD-02-result-security.test.ts)<br>[US-GRD-02-result-route.test.tsx](../../frontend/src/features/grading/__tests__/UC-08-view-result/US-GRD-02-result-route.test.tsx) |

## US-GRD-03 – Chấm Writing theo rubric 4 tiêu chí trên màn hình chia đôi

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-03 | Tính và làm tròn band tổng IELTS | TC-028 | Tính band tổng cho 4 bộ điểm có trung bình .25 và .75 | Làm tròn đúng quy tắc trong FR-GRD-04 | [writing-band.unit.test.ts](../../backend/src/modules/grading/__tests__/writing-band.unit.test.ts) |
| AC2-US-GRD-03 | Màn chấm đủ thông tin | TC-027 | Teacher mở màn hình chấm Writing và nhập 4 tiêu chí | Bài làm kèm số từ bên trái; mỗi tiêu chí nhận 0–9 bước 0,5 và nhận xét | [US-GRD-03-grading-work.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-03-grading-work.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts) |
| AC3-US-GRD-03 | Điểm không hợp lệ | TC-210 | Nhập 9.5 hoặc 6.25 | Từ chối | [writing-band.unit.test.ts](../../backend/src/modules/grading/__tests__/writing-band.unit.test.ts)<br>[US-GRD-03-grading-screen.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-03-grading-screen.test.tsx) |

## US-GRD-04 – Lưu nháp và công bố điểm Writing cho học sinh

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-04 | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) | TC-029 | Lưu nháp rồi Student mở bài | Chỉ thấy Đã nộp, không có điểm | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts)<br>[US-GRD-04-student-visibility.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts)<br>[US-GRD-04-publish-score.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.tsx)<br>[US-GRD-04-student-visibility.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.tsx) |
| AC1-US-GRD-04 | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) | TC-211 | Công bố rồi Student mở bài | Thấy 4 điểm, nhận xét và band | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts)<br>[US-GRD-04-student-visibility.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.ts)<br>[UC-07-grade-writing.spec.ts](../../e2e/tests/UC-07-grade-writing.spec.ts)<br>[US-GRD-04-publish-score.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.tsx)<br>[US-GRD-04-student-visibility.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-student-visibility.test.tsx) |
| AC2-US-GRD-04 | Chặn công bố khi thiếu tiêu chí | TC-212 | Công bố khi mới có 3/4 tiêu chí | Từ chối, đánh dấu tiêu chí thiếu | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts)<br>[US-GRD-04-publish-score.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.tsx) |
| AC3-US-GRD-04 | Không sửa sau khi công bố | TC-213 | Sửa điểm đã công bố | Từ chối, điểm giữ nguyên | [US-GRD-04-publish-score.test.ts](../../backend/src/modules/grading/__tests__/UC-07-grade-writing/US-GRD-04-publish-score.test.ts) |

## US-GRD-05 – Gợi ý chấm Writing bằng AI chạy nền không chặn chấm tay

Use Case: UC-07

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-05 | Gợi ý AI thành công và Teacher chỉnh sửa | TC-036 | Bấm Gợi ý AI | Tiếp nhận trong 300 ms, sau đó có band và lỗi kèm trích dẫn | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts) |
| AC1-US-GRD-05 | Gợi ý AI thành công và Teacher chỉnh sửa | TC-214 | Áp dụng gợi ý, sửa điểm rồi công bố | Điểm của Teacher được dùng | [US-GRD-05-ai-suggestion.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.tsx) |
| AC2-US-GRD-05 | AI lỗi hoặc quá 90 giây (Scenario UC-07) | TC-215 | AI trả lời sau 90 giây | Báo thất bại, thử lại được | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts) |
| AC2-US-GRD-05 | AI lỗi hoặc quá 90 giây (Scenario UC-07) | TC-216 | Kết quả sai định dạng | Thử lại tối đa 2 lần rồi báo lỗi | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts)<br>[ai.validate.unit.test.ts](../../backend/src/modules/grading/ai/__tests__/ai.validate.unit.test.ts) |
| AC2-US-GRD-05 | AI lỗi hoặc quá 90 giây (Scenario UC-07) | TC-217 | Dịch vụ AI lỗi khi đang chấm tay | Điểm đã nhập còn nguyên | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts)<br>[US-GRD-05-ai-suggestion.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.tsx) |
| AC3-US-GRD-05 | AI không tự quyết định điểm | TC-218 | AI trả kết quả | Không ghi vào điểm hay trạng thái công bố | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts) |
| AC4-US-GRD-05 | Tắt gợi ý AI | TC-219 | Yêu cầu gợi ý khi đang tắt | Báo đang tắt, chấm tay vẫn chạy | [US-GRD-05-ai-suggestion.test.ts](../../backend/src/modules/grading/ai/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.ts)<br>[US-GRD-05-ai-suggestion.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-05-ai-suggestion.test.tsx) |

## US-GRD-09 – Hiện đủ ngữ cảnh khi chấm và xem lại

Use Case: UC-07, UC-08

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-GRD-09 | Đề bài cạnh bài làm | TC-056 | Teacher mở bài Writing | Thấy đề bài và số từ tối thiểu cạnh bài làm | [UC-07-grading-context.spec.ts](../../e2e/tests/UC-07-grading-context.spec.ts)<br>[US-GRD-09-grading-context.test.tsx](../../frontend/src/features/grading/__tests__/UC-07-grade-writing/US-GRD-09-grading-context.test.tsx) |
| AC2-US-GRD-09 | Đáp án theo nhãn | TC-220 | Student xem lại câu trắc nghiệm | Hiện nhãn và nội dung, không hiện mã nội bộ | [UC-08-reading-review.spec.ts](../../e2e/tests/UC-08-reading-review.spec.ts) |

## US-DSH-01 – Xem bài sắp đến hạn và buổi học sắp tới trên trang chủ

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-01 | Hiển thị trang chủ học sinh | TC-030 | Student vào trang chủ | Thấy bài sắp đến hạn và buổi học sắp tới | [UC-09-student-home.spec.ts](../../e2e/tests/UC-09-student-home.spec.ts) |
| AC2-US-DSH-01 | Chỉ dữ liệu của lớp mình | TC-225 | Student có lớp khác không tham gia | Không thấy bài và buổi học của lớp đó | [US-DSH-01-student-home.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-01-student-home.test.ts) |

## US-DSH-02 – Xem Dashboard tỷ lệ nộp và band trung bình của lớp

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-02 | Tải dashboard lớp nhanh và chính xác | TC-037 | Mở dashboard với 50 học sinh × 20 bài | Dưới 1 giây | [US-DSH-02-class-dashboard.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-02-class-dashboard.test.ts) |
| AC1-US-DSH-02 | Tải dashboard lớp nhanh và chính xác | TC-226 | Mở dashboard lớp có điểm nháp và điểm công bố | Chỉ tính điểm đã công bố | [US-DSH-02-class-dashboard.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-02-class-dashboard.test.ts) |
| AC2-US-DSH-02 | Không phải chủ lớp | TC-227 | Student hoặc Teacher khác mở dashboard | Từ chối | [US-DSH-02-class-dashboard.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-02-class-dashboard.test.ts) |

## US-DSH-03 – Xuất bảng điểm cả lớp ra file CSV

Use Case: UC-09

| AC | Tiêu chí | TC | Tình huống | Kết quả mong đợi | File test |
| --- | --- | --- | --- | --- | --- |
| AC1-US-DSH-03 | Xuất bảng điểm CSV | TC-228 | Xuất CSV của lớp | Đủ học sinh và điểm, bài chưa công bố để trống | [US-DSH-03-export-csv.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-03-export-csv.test.ts) |
| AC2-US-DSH-03 | Không phải chủ lớp | TC-229 | Student hoặc Teacher khác xuất CSV | Từ chối | [US-DSH-03-export-csv.test.ts](../../backend/src/modules/dashboard/__tests__/UC-09-dashboard/US-DSH-03-export-csv.test.ts) |

## TC chưa gắn hoặc không gắn AC

`—` là TC phi chức năng hoặc nghiệm thu chung, không thuộc AC nào. Mã dạng `US-TAKE-10/AC2*` là AC dự kiến của story chưa được cấp mã; khi làm story đó phải cấp mã và tách TC.

| TC | AC dự kiến | Yêu cầu | Loại | Tình huống | File test |
| --- | --- | --- | --- | --- | --- |
| TC-031 | — | NFR-PERF-01 | Performance | Kiểm thử tải với 50 học sinh × 20 bài được giao | [grading.spec.ts](../../backend/perf/grading.spec.ts) |
| TC-032 | — | NFR-SEC-03 | Security | Mở Pull Request có chứa một khóa giả | [secret-scan.yml](../../.github/workflows/secret-scan.yml) |
| TC-033 | — | NFR-MNT-01 | Review | Kiểm tra báo cáo coverage và lịch sử review | Chưa có test |
| TC-034 | — | NFR-MNT-02 | Review | Đối chiếu tài liệu API với bản đang triển khai | Chưa có test |
| TC-035 | — | NFR-DEP-01 | Integration | Chạy script dữ liệu demo trên môi trường mới | [demo-seed.test.ts](../../backend/src/shared/seed/__tests__/demo-seed.test.ts) |
| TC-038 | — | FR-ASG-05, FR-AUTH-03 | Integration | Tắt cờ Listening và Speaking, gọi API tạo đề hai kỹ năng này; chạy lại luồng Reading và Writing | Chưa có test |
| TC-039 | US-EXM-07/AC3* | FR-EXM-07, FR-EXM-10 | Integration | Xuất bản đề Listening thiếu audio part 2, rồi bổ sung; giao đề và thử sửa | Chưa có test |
| TC-040 | US-EXM-07/AC1*, US-EXM-07/AC2* | FR-EXM-08, NFR-SEC-06 | Integration | Tải MP3 hợp lệ, PDF đổi đuôi thành MP3, file 51 MB | Chưa có test |
| TC-041 | — | NFR-SEC-05, FR-AUTH-03 | Security | Chủ bài, Teacher của lớp, học sinh khác và Teacher khác xin link bản ghi; mở link sau 11 phút | Chưa có test |
| TC-042 | US-EXM-08/AC1*, US-EXM-08/AC2* | FR-EXM-09, FR-EXM-10 | Integration | Xuất bản đề Speaking thiếu chủ đề Part 2, rồi bổ sung | Chưa có test |
| TC-043 | US-ASG-05/AC1* | FR-ASG-05 | Integration | Giao đề audio 30 phút với 32 và 33 phút; giao đề Listening chưa có bảng band; bắt đầu khi còn 10 phút tới deadline | Chưa có test |
| TC-044 | US-TAKE-09/AC1*, US-TAKE-09/AC2* | FR-TAKE-11, NFR-REL-05 | E2E | Thử loa, bắt đầu, chờ tải xong audio rồi ngắt mạng giữa part | Chưa có test |
| TC-045 | US-TAKE-10/AC1*, US-TAKE-10/AC2* | FR-TAKE-12 | E2E | Tải lại trang khi audio ở phút thứ 3; quay lại part đã nghe | Chưa có test |
| TC-046 | US-TAKE-10/AC2* | FR-TAKE-12 | Integration | Gửi vị trí nghe nhỏ hơn vị trí đã ghi; gửi từ hai tab | Chưa có test |
| TC-047 | US-GRD-06/AC2* | NFR-SEC-02 | Security | Đọc mọi dữ liệu trả về khi đang làm và trước deadline + 30 giây của bài Listening | Chưa có test |
| TC-048 | US-GRD-06/AC1* | FR-GRD-08 | Unit | Chấm 40 câu với số đúng 39, 38, 32, 30, 23, 16, 11 | Chưa có test |
| TC-049 | US-GRD-06/AC2* | FR-GRD-09 | Integration | Mở kết quả Listening trước, đúng và sau deadline + 30 giây | Chưa có test |
| TC-050 | US-TAKE-11/AC1*, US-TAKE-11/AC2* | FR-TAKE-13, NFR-USA-03 | E2E | Từ chối micro; cấp quyền nhưng chưa xác nhận thông báo; hoàn tất cả hai | Chưa có test |
| TC-051 | US-TAKE-12/AC1*, US-TAKE-12/AC2* | FR-TAKE-14 | E2E | Làm đủ 3 part với micro giả; kết thúc sớm một câu | Chưa có test |
| TC-052 | US-TAKE-13/AC1* | FR-TAKE-15, NFR-REL-04 | E2E | Thu 3 câu khi offline rồi có mạng; tải lại trang sau khi thu 20 giây của câu khác | Chưa có test |
| TC-053 | US-TAKE-13/AC2* | FR-TAKE-15, NFR-TIME-03 | Integration | Đồng hồ giả lập: đăng ký ở giây 20 và giây 31 sau giờ kết thúc; file tới phút 14 và phút 16 | Chưa có test |
| TC-054 | US-GRD-07/AC1*, US-GRD-07/AC2* | FR-GRD-10 | E2E | Teacher mở bài có một câu thiếu bản ghi, nghe và nhập 4 điểm | Chưa có test |
| TC-055 | US-GRD-08/AC1*, US-GRD-08/AC2* | FR-GRD-11 | Integration | Lưu nháp 6.5, 6.5, 6, 6; Student xem; Teacher công bố; thử công bố khi thiếu P | Chưa có test |
| TC-057 | — | FR-EXM-07, FR-EXM-09, FR-ASG-05 | E2E | Nghiệm thu: Teacher soạn, giao 4 kỹ năng; Student làm và nộp; chấm; Student xem kết quả | Chưa có test |
| TC-058 | — | NFR-USA-03 | Review | Thu và phát lại bằng micro thật trên Chrome, Edge, Firefox; phát chéo giữa các trình duyệt | Chưa có test |
| TC-059 | — | NFR-PERF-05 | Performance | Tải audio 30 phút (khoảng 14 MB) ở 10 Mbps | Chưa có test |
| TC-060 | US-EXM-09/AC1* | FR-EXM-11, FR-TAKE-16 | E2E | Soạn đề hai task có hình; Student chuyển qua lại và nộp | Chưa có test |
| TC-061 | US-GRD-10/AC1* | FR-GRD-13 | Unit | Task 1 và Task 2 có trung bình 6.0 và 7.0; 5.0 và 6.5 | Chưa có test |
| TC-062 | US-EXM-06/AC1*, US-EXM-10/AC2* | FR-EXM-06, FR-EXM-12 | Unit | Chấm Matching Headings, Information, Features; chấm lại đề cũ | Chưa có test |
| TC-063 | US-EXM-10/AC1* | FR-EXM-13 | Unit | Choose TWO: đúng 2, đúng 1, chọn 3; giao đề 27 câu | Chưa có test |
| TC-064 | — | FR-EXM-14 | E2E | Soạn và làm câu gắn nhãn bản đồ | Chưa có test |
| TC-065 | US-GRD-11/AC1* | FR-GRD-14 | Integration | Mở màn xem lại trước và sau mốc mở đáp án | Chưa có test |
| TC-066 | — | NFR-SEC-07 | Integration | Đồng hồ giả lập: ngày 89 và ngày 91 sau công bố | Chưa có test |
