# Bảng đổi mã tiêu chí nghiệm thu (AC)

Từ 31/12/2026 (`CR-13` / `D-20`), mã AC có dạng `AC<n>-<US>`, ví dụ `AC2-US-CLS-01`, và chỉ được cấp trong [`user-stories.md`](../requirements/user-stories.md). Bảng này dùng khi gặp mã cũ `AC-<số spec>-<số thứ tự>` trong `plan.md`, `tasks.md`, `research.md`, mục History hoặc commit và PR trước ngày đó. Các tài liệu này là hồ sơ đã qua nên giữ nguyên mã cũ.

Mỗi mã cũ ứng với đúng một mã mới. Một mã mới có thể nhận nhiều mã cũ, vì trước đây hai spec cùng mô tả một tiêu chí.

## `specs/001-auth`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-001-01` | `AC1-US-AUTH-01` | Đăng ký hợp lệ |
| `AC-001-02` | `AC2-US-AUTH-01` | Email trùng hoặc mật khẩu ngắn |
| `AC-001-03` | `AC1-US-AUTH-02` | Đăng nhập và đăng xuất |
| `AC-001-04` | `AC2-US-AUTH-02` | Sai thông tin đăng nhập |
| `AC-001-05` | `AC1-US-AUTH-02` | Đăng nhập và đăng xuất |
| `AC-001-06` | `AC3-US-AUTH-02` | Phiên hết hạn sau 24 giờ |
| `AC-001-07` | `AC1-US-AUTH-03` | Student gọi API trái phép |
| `AC-001-08` | `AC1-US-AUTH-03` | Student gọi API trái phép |

## `specs/002-classroom`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-002-01` | `AC1-US-CLS-01` | Tạo và sửa lớp |
| `AC-002-02` | `AC1-US-CLS-02` | Tạo lại mã tham gia |
| `AC-002-03` | `AC2-US-CLS-01` | Lưu trữ lớp |
| `AC-002-04` | `AC1-US-CLS-03` | Tham gia lớp hợp lệ |
| `AC-002-05` | `AC1-US-CLS-03` | Tham gia lớp hợp lệ |
| `AC-002-06` | `AC2-US-CLS-03` | Mã sai hoặc đã đổi |
| `AC-002-07` | `AC3-US-CLS-03` | Đã ở trong lớp |
| `AC-002-08` | `AC1-US-CLS-04` | Xóa học sinh khỏi lớp |
| `AC-002-09` | `AC2-US-CLS-04` | Chặn xóa khi đang thi |
| `AC-002-10` | `AC2-US-CLS-05` | Dữ liệu buổi học không hợp lệ |
| `AC-002-11` | `AC1-US-CLS-06` | Xem lịch đa lớp |
| `AC-002-12` | `AC1-US-CLS-05` | Tạo buổi học hợp lệ |

## `specs/003-exam-authoring`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-003-01` | `AC1-US-EXM-01` | Dán passage và tạo nhóm câu |
| `AC-003-02` | `AC2-US-EXM-02` | Kế thừa dạng câu và cảnh báo đổi dạng |
| `AC-003-03` | `AC1-US-EXM-03` | Tự đánh lại số thứ tự câu |
| `AC-003-04` | `AC1-US-EXM-04` | Tạo đề Writing Task 2 |
| `AC-003-05` | `AC1-US-EXM-05` | Không xuất bản được đề thiếu đáp án (Scenario SRS) |
| `AC-003-06` | `AC2-US-EXM-04` | Đề bài rỗng |
| `AC-003-07` | `AC3-US-EXM-05` | Khóa sửa sau khi giao |

## `specs/004-assignment`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-004-01` | `AC1-US-ASG-01` | Giao bài hợp lệ |
| `AC-004-02` | `AC2-US-ASG-01` | Chặn đề Nháp hoặc sai thời gian |
| `AC-004-03` | `AC1-US-ASG-03` | Hiển thị đúng 5 trạng thái |
| `AC-004-04` | `AC2-US-ASG-02` | Học sinh vào lớp muộn |
| `AC-004-05` | `AC1-US-ASG-04` | Bảng theo dõi nộp bài |

## `specs/005-exam-room-ui`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-005-01` | – | Review thiết kế phòng thi; chuyển thành tiêu chí hoàn thành của `T-013` |
| `AC-005-02` | `AC1-US-TAKE-02` | Bố cục IELTS Reading on Computer |
| `AC-005-03` | `AC2-US-TAKE-02` | Ba trạng thái câu |
| `AC-005-04` | `AC1-US-TAKE-04` | Cảnh báo 5 phút cuối |
| `AC-005-05` | `AC1-US-TAKE-03` | Bộ đếm từ thời gian thực |
| `AC-005-06` | `AC1-US-TAKE-07` | Xác nhận nộp bài Reading và Writing |
| `AC-005-07` | `AC1-US-TAKE-05` | Tự lưu trực tuyến (NFR-REL-01) |
| `AC-005-08` | `AC2-US-TAKE-05` | Làm bài khi mất mạng (NFR-REL-02) |

## `specs/006-attempt-engine`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-006-01` | `AC1-US-TAKE-01` | Chặn bởi deadline (Scenario UC-05) |
| `AC-006-02` | `AC2-US-TAKE-06` | Mở lại trên thiết bị khác |
| `AC-006-03` | `AC1-US-ASG-02` | Cổng đóng ngoài khung giờ (Scenario UC-05) |
| `AC-006-04` | `AC4-US-TAKE-01` | Lượt làm đã hết giờ hoặc đã đóng |
| `AC-006-05` | `AC5-US-TAKE-01` | Phiên đăng nhập không đủ thời gian |
| `AC-006-06` | `AC1-US-TAKE-06` | Khôi phục sau khi tải lại trang (Scenario SRS) |
| `AC-006-07` | `AC2-US-TAKE-01` | Chống đổi giờ thiết bị (Scenario SRS) |
| `AC-006-08` | `AC3-US-TAKE-06` | Bản cập nhật sau cùng thắng |
| `AC-006-09` | `AC3-US-TAKE-05` | Từ chối riêng câu không hợp lệ |
| `AC-006-10` | `AC3-US-TAKE-08` | Từ chối sau ân hạn |
| `AC-006-11` | `AC4-US-TAKE-05` | Chỉ báo đã lưu khi lưu xong |
| `AC-006-12` | `AC5-US-TAKE-05` | Gửi lại không ghi trùng |
| `AC-006-13` | `AC2-US-TAKE-07` | Nộp trọn vẹn |
| `AC-006-14` | `AC2-US-TAKE-08` | Nộp trong 30 giây ân hạn |
| `AC-006-15` | `AC3-US-TAKE-07` | Nộp lại không tạo kết quả khác |
| `AC-006-16` | `AC4-US-TAKE-07` | Vẫn nhận bài chưa đủ |
| `AC-006-17` | `AC1-US-TAKE-08` | Tự đóng khi đã đóng trình duyệt (Scenario UC-06) |
| `AC-006-18` | `AC4-US-TAKE-08` | Student nộp cùng lúc hệ thống tự đóng |
| `AC-006-19` | `AC5-US-TAKE-08` | Nhiều máy chủ cùng quét |
| `AC-006-20` | `AC1-US-GRD-05` | Gợi ý AI thành công và Teacher chỉnh sửa |
| `AC-006-21` | `AC2-US-GRD-05` | AI lỗi hoặc quá 90 giây (Scenario UC-07) |
| `AC-006-22` | `AC3-US-GRD-05` | AI không tự quyết định điểm |
| `AC-006-23` | `AC4-US-GRD-05` | Tắt gợi ý AI |

## `specs/007-exam-room-live`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-007-01` | `AC3-US-TAKE-01` | Phòng thi hiển thị đề và đồng hồ |
| `AC-007-02` | `AC6-US-TAKE-01` | Thông báo khi không vào được |
| `AC-007-03` | `AC7-US-TAKE-01` | Không kết nối được máy chủ |
| `AC-007-04` | `AC1-US-TAKE-05` | Tự lưu trực tuyến (NFR-REL-01) |
| `AC-007-05` | `AC2-US-TAKE-05` | Làm bài khi mất mạng (NFR-REL-02) |
| `AC-007-06` | `AC4-US-TAKE-06` | Hiện bản mới từ thiết bị khác |
| `AC-007-07` | `AC1-US-TAKE-06` | Khôi phục sau khi tải lại trang (Scenario SRS) |
| `AC-007-08` | `AC1-US-TAKE-06` | Khôi phục sau khi tải lại trang (Scenario SRS) |
| `AC-007-09` | `AC1-US-TAKE-07` | Xác nhận nộp bài Reading và Writing |
| `AC-007-10` | `AC6-US-TAKE-08` | Màn hình tự nộp khi hết giờ |
| `AC-007-11` | `AC5-US-TAKE-07` | Dọn bản nháp sau khi nộp |
| `AC-007-12` | `AC3-US-AUTH-02` | Phiên hết hạn sau 24 giờ |
| `AC-007-13` | `AC7-US-TAKE-08` | Bài đã đóng ở nơi khác |
| `AC-007-14` | `AC4-US-AUTH-02` | Đăng xuất khi còn bài chưa đồng bộ |
| `AC-007-15` | `AC6-US-TAKE-05` | Xin giữ dữ liệu trên máy |

## `specs/008-grading-results`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-008-01` | `AC1-US-GRD-01` | Chấm tự động 3 dạng câu Reading |
| `AC-008-02` | `AC1-US-GRD-01` | Chấm tự động 3 dạng câu Reading |
| `AC-008-03` | `AC2-US-GRD-01` | Không chấm hai lần |
| `AC-008-04` | `AC2-US-GRD-02` | Chặn khi đang làm hoặc không phải chủ bài |
| `AC-008-05` | `AC1-US-GRD-02` | Xem đáp án Reading ngay sau khi nộp — Scenario UC-08, CR-11 |
| `AC-008-06` | `AC1-US-GRD-04` | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) |
| `AC-008-07` | `AC2-US-GRD-03` | Màn chấm đủ thông tin |
| `AC-008-08` | `AC1-US-GRD-04` | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) |
| `AC-008-09` | `AC1-US-GRD-04` | Ẩn điểm khi lưu nháp và hiện sau công bố (Scenario UC-07) |
| `AC-008-10` | `AC2-US-GRD-04` | Chặn công bố khi thiếu tiêu chí |
| `AC-008-11` | `AC1-US-GRD-05` | Gợi ý AI thành công và Teacher chỉnh sửa |
| `AC-008-12` | `AC2-US-GRD-05` | AI lỗi hoặc quá 90 giây (Scenario UC-07) |

## `specs/015-landing-login`

| Mã cũ | Mã mới | Tiêu chí |
| --- | --- | --- |
| `AC-015-01` | `AC1-US-AUTH-04` | Mở form |
| `AC-015-02` | `AC2-US-AUTH-04` | Đóng form |
| `AC-015-03` | `AC3-US-AUTH-04` | Chọn sẵn vai trò |
| `AC-015-04` | `AC6-US-AUTH-04` | Mở thẳng địa chỉ form |
| `AC-015-05` | `AC7-US-AUTH-04` | Đã đăng nhập |
| `AC-015-06` | `AC4-US-AUTH-04` | Giữ đường về phòng thi |
| `AC-015-07` | `AC4-US-AUTH-04` | Giữ đường về phòng thi |
| `AC-015-08` | `AC5-US-AUTH-04` | Tính năng chưa có |
| `AC-015-09` | `AC8-US-AUTH-04` | Không nhắc gợi ý AI khi đang tắt |
| `AC-015-10` | `AC9-US-AUTH-04` | Một tên sản phẩm |
| `AC-015-11` | `AC10-US-AUTH-04` | Xem trên điện thoại |

## Mã mới không có mã cũ

Bốn tiêu chí này đã có trong `user-stories.md` nhưng trước đây spec không ghi (`CR-13`):

| Mã mới | Tiêu chí |
| --- | --- |
| `AC2-US-AUTH-03` | Teacher truy cập lớp của Teacher khác |
| `AC1-US-EXM-02` | Form đổi theo dạng câu (Scenario SRS) |
| `AC2-US-EXM-05` | Lưu nháp đề chưa đủ |
| `AC1-US-GRD-03` | Tính và làm tròn band tổng IELTS |

Ngày 01/01/2027, `CR-13` tách tiếp các tiêu chí gộp nhiều kết quả và cấp thêm 17 mã mới, chủ yếu là luồng lỗi: `AC3`, `AC4`, `AC5-US-CLS-01`; `AC2-US-EXM-01`; `AC3-US-EXM-04`; `AC4`, `AC5-US-EXM-05`; `AC3`, `AC4-US-ASG-01`; `AC7`, `AC8-US-TAKE-05`; `AC6-US-TAKE-07`; `AC3-US-GRD-03`; `AC3-US-GRD-04`; `AC2-US-DSH-01`; `AC2-US-DSH-02`; `AC2-US-DSH-03`. Năm tiêu chí cũ dạng `AC1`, `AC2` của US-GRD-09, US-DSH-01, US-DSH-02 và US-DSH-03 được cấp mã đầy đủ.

## Story chưa làm (CR-13)

Trước `CR-13`, 20 story của Listening, Speaking, Sprint 3 (mới) và Backlog ghi `AC1`, `AC2`. Nay `AC<n>` của story đó thành `AC<n>-<US>`, số giữ nguyên; phần AC gộp được tách ra hoặc thêm với số tiếp theo. Ví dụ `AC1` của US-CLS-07 tách thành `AC1-US-CLS-07` và `AC2-US-CLS-07`.

## TC cũ và phần đã tách ra (CR-13)

Trước `CR-13`, một TC có thể kiểm nhiều tiêu chí. Mã TC cũ được giữ và thu hẹp còn một AC; phần còn lại chuyển sang mã mới. Bảng chỉ ghi các mã mới tách ra từ test đã có; TC mới khác nằm trong [`testing-and-quality.md`](testing-and-quality.md).

| TC cũ | AC còn lại của TC cũ | TC tách ra (AC) |
| --- | --- | --- |
| `TC-001` | `AC1-US-AUTH-01` | `TC-071` (AC2-US-AUTH-01), `TC-072` (AC2-US-AUTH-01) |
| `TC-002` | `AC1-US-AUTH-02` | `TC-074` (AC1-US-AUTH-02), `TC-075` (AC2-US-AUTH-02) |
| `TC-003` | `AC3-US-AUTH-02` | `TC-079` (AC1-US-AUTH-03), `TC-080` (AC1-US-AUTH-03), `TC-081` (AC2-US-AUTH-03) |
| `TC-005` | `AC1-US-CLS-01` | `TC-090` (AC1-US-CLS-01), `TC-091` (AC2-US-CLS-01), `TC-092` (AC3-US-CLS-01), `TC-094` (AC4-US-CLS-01), `TC-097` (AC1-US-CLS-02), `TC-103` (AC1-US-CLS-04), `TC-104` (AC1-US-CLS-04), `TC-106` (AC2-US-CLS-04) |
| `TC-006` | `AC1-US-CLS-03` | `TC-097` (AC1-US-CLS-02), `TC-098` (AC1-US-CLS-03), `TC-101` (AC2-US-CLS-03) |
| `TC-007` | `AC2-US-CLS-05` | `TC-109` (AC1-US-CLS-06), `TC-110` (AC1-US-CLS-06) |
| `TC-008` | `AC1-US-EXM-02` | `TC-118` (AC2-US-EXM-02) |
| `TC-009` | `AC1-US-EXM-04` | `TC-121` (AC1-US-EXM-04), `TC-122` (AC2-US-EXM-04), `TC-123` (AC3-US-EXM-04), `TC-131` (AC4-US-EXM-05) |
| `TC-010` | `AC1-US-EXM-05` | `TC-124` (AC1-US-EXM-05), `TC-125` (AC1-US-EXM-05), `TC-126` (AC1-US-EXM-05), `TC-128` (AC3-US-EXM-05), `TC-129` (AC3-US-EXM-05), `TC-130` (AC4-US-EXM-05), `TC-132` (AC5-US-EXM-05) |
| `TC-011` | `AC1-US-EXM-03` | `TC-120` (AC1-US-EXM-03) |
| `TC-012` | `AC1-US-ASG-01` | `TC-144` (AC2-US-ASG-01), `TC-145` (AC2-US-ASG-01), `TC-146` (AC2-US-ASG-01), `TC-147` (AC3-US-ASG-01), `TC-148` (AC4-US-ASG-01), `TC-151` (AC2-US-ASG-02) |
| `TC-014` | `AC1-US-ASG-04` | `TC-105` (AC1-US-CLS-04) |
| `TC-015` | `AC2-US-TAKE-01` | `TC-153` (AC1-US-TAKE-01), `TC-194` (AC2-US-TAKE-08) |
| `TC-016` | `AC1-US-TAKE-02` | `TC-168` (AC2-US-TAKE-02), `TC-169` (AC2-US-TAKE-02) |
| `TC-017` | `AC1-US-TAKE-04` | `TC-158` (AC3-US-TAKE-01), `TC-178` (AC7-US-TAKE-05) |
| `TC-023` | `AC1-US-TAKE-08` | `TC-194` (AC2-US-TAKE-08), `TC-198` (AC5-US-TAKE-08) |
| `TC-025` | `AC1-US-GRD-01` | `TC-191` (AC4-US-TAKE-07), `TC-203` (AC1-US-GRD-01), `TC-204` (AC1-US-GRD-01), `TC-205` (AC1-US-GRD-01), `TC-206` (AC2-US-GRD-01) |
| `TC-026` | `AC1-US-GRD-02` | `TC-208` (AC2-US-GRD-02), `TC-209` (AC2-US-GRD-02), `TC-211` (AC1-US-GRD-04) |
| `TC-028` | `AC1-US-GRD-03` | `TC-210` (AC3-US-GRD-03) |
| `TC-029` | `AC1-US-GRD-04` | `TC-082` (AC2-US-AUTH-03), `TC-211` (AC1-US-GRD-04), `TC-212` (AC2-US-GRD-04), `TC-213` (AC3-US-GRD-04) |
| `TC-036` | `AC1-US-GRD-05` | `TC-082` (AC2-US-AUTH-03), `TC-215` (AC2-US-GRD-05), `TC-216` (AC2-US-GRD-05), `TC-217` (AC2-US-GRD-05), `TC-218` (AC3-US-GRD-05), `TC-219` (AC4-US-GRD-05) |
| `TC-056` | `AC1-US-GRD-09` | `TC-220` (AC2-US-GRD-09) |
| `TC-067` | `AC1-US-AUTH-04` | `TC-083` (AC2-US-AUTH-04), `TC-084` (AC3-US-AUTH-04), `TC-085` (AC6-US-AUTH-04), `TC-086` (AC7-US-AUTH-04) |
| `TC-069` | `AC5-US-AUTH-04` | `TC-087` (AC8-US-AUTH-04), `TC-088` (AC9-US-AUTH-04) |

## TC của story chưa làm (CR-13)

Các TC này chưa có test vì chưa có code. TC cũ thu hẹp còn một AC; phần còn lại chuyển sang mã mới.

| TC cũ | AC còn lại của TC cũ | TC tách ra (AC) |
| --- | --- | --- |
| `TC-038` | `AC6-US-ASG-05` | — |
| `TC-039` | `AC3-US-EXM-07` | `TC-241` (AC4-US-EXM-07) |
| `TC-040` | `AC1-US-EXM-07` | `TC-238` (AC2-US-EXM-07), `TC-239` (AC2-US-EXM-07) |
| `TC-041` | `AC3-US-AUTH-03` | `TC-236` (AC3-US-AUTH-03) |
| `TC-042` | `AC1-US-EXM-08` | `TC-243` (AC2-US-EXM-08) |
| `TC-043` | `AC1-US-ASG-05` | `TC-249` (AC3-US-ASG-05), `TC-250` (AC4-US-ASG-05), `TC-251` (AC5-US-ASG-05) |
| `TC-044` | `AC1-US-TAKE-09` | `TC-252` (AC2-US-TAKE-09) |
| `TC-045` | `AC2-US-TAKE-10` | `TC-254` (AC1-US-TAKE-10) |
| `TC-046` | `AC2-US-TAKE-10` | — |
| `TC-047` | `AC2-US-GRD-06` | — |
| `TC-048` | `AC1-US-GRD-06` | — |
| `TC-049` | `AC3-US-GRD-06` | — |
| `TC-050` | `AC3-US-TAKE-11` | `TC-256` (AC1-US-TAKE-11), `TC-257` (AC2-US-TAKE-11) |
| `TC-051` | `AC1-US-TAKE-12` | `TC-258` (AC2-US-TAKE-12) |
| `TC-052` | `AC1-US-TAKE-13` | `TC-262` (AC3-US-TAKE-13) |
| `TC-053` | `AC2-US-TAKE-13` | `TC-263` (AC4-US-TAKE-13), `TC-264` (AC4-US-TAKE-13) |
| `TC-054` | `AC1-US-GRD-07` | `TC-266` (AC2-US-GRD-07), `TC-267` (AC3-US-GRD-07) |
| `TC-055` | `AC2-US-GRD-08` | `TC-268` (AC1-US-GRD-08), `TC-269` (AC3-US-GRD-08) |
| `TC-060` | `AC1-US-EXM-09` | — |
| `TC-061` | `AC1-US-GRD-10` | — |
| `TC-062` | `AC1-US-EXM-06` | `TC-140` (AC2-US-EXM-10), `TC-142` (AC4-US-EXM-10), `TC-143` (AC4-US-EXM-10) |
| `TC-063` | `AC1-US-EXM-10` | `TC-139` (AC1-US-EXM-10), `TC-141` (AC3-US-EXM-10) |
| `TC-064` | `AC5-US-EXM-10` | — |
| `TC-065` | `AC1-US-GRD-11` | `TC-224` (AC2-US-GRD-11) |

TC mới hoàn toàn: `TC-111` (AC1-US-CLS-07), `TC-112` (AC2-US-CLS-07), `TC-113` (AC3-US-CLS-07), `TC-133` (AC2-US-EXM-06), `TC-134` (AC2-US-EXM-09), `TC-135` (AC2-US-EXM-09), `TC-136` (AC3-US-EXM-09), `TC-137` (AC4-US-EXM-09), `TC-138` (AC5-US-EXM-09), `TC-221` (AC1-US-GRD-10), `TC-222` (AC2-US-GRD-10), `TC-223` (AC1-US-GRD-11), `TC-230` (AC1-US-DSH-04), `TC-231` (AC2-US-DSH-04), `TC-232` (AC1-US-NTF-01), `TC-233` (AC1-US-NTF-01), `TC-234` (AC1-US-NTF-02), `TC-235` (AC1-US-NTF-02), `TC-237` (AC3-US-EXM-05), `TC-240` (AC3-US-EXM-07), `TC-242` (AC5-US-EXM-07), `TC-244` (AC2-US-EXM-08), `TC-245` (AC3-US-EXM-08), `TC-246` (AC1-US-ASG-05), `TC-247` (AC2-US-ASG-05), `TC-248` (AC2-US-ASG-05), `TC-253` (AC3-US-TAKE-09), `TC-255` (AC3-US-TAKE-10), `TC-259` (AC3-US-TAKE-12), `TC-260` (AC3-US-TAKE-12), `TC-261` (AC4-US-TAKE-12), `TC-265` (AC5-US-TAKE-13), `TC-270` (AC3-US-GRD-08), `TC-271` (AC4-US-GRD-08), `TC-272` (AC5-US-GRD-08). `TC-274` (NFR-PERF-03) và `TC-275` (NFR-USA-02) là TC phi chức năng, không thuộc AC nào.
