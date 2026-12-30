# API Contract v1.2 — Sprint 3 (mới)

| Thuộc tính | Giá trị |
|---|---|
| Document ID | AC-03 |
| Version | 1.2.0 |
| Ngày | 27/12/2026 |
| Trạng thái | Phạm vi đã được PO duyệt theo CR-10. Đây là hợp đồng đích, chưa triển khai |
| Baseline | API contract v1.1.1, SA-01 v1.3, Database Design mục 12 |
| Đi kèm | [`03-api-contract-v1.2.openapi.yaml`](03-api-contract-v1.2.openapi.yaml) (đủ 52 API), [`03-endpoint-registry-v1.2.csv`](03-endpoint-registry-v1.2.csv) |

## 1. Cách dùng hai phiên bản

- [`03-api-contract-v1.1.md`](03-api-contract-v1.1.md) (v1.1.1) vẫn là hợp đồng của bản đang chạy. Quy ước chung ở mục 2, 3 và 7 của file đó tiếp tục áp dụng.
- File này chỉ mô tả phần mới và phần thay đổi. File OpenAPI v1.2 chứa đầy đủ 52 API; API mới hoặc thay đổi có nhãn `x-contract-change: v1.2`.
- Mỗi task của Sprint 3 (mới) triển khai xong phần nào thì phần đó theo v1.2. Khi task cuối lên staging, v1.2 thay hẳn v1.1.1 (TC-034).

**Tương thích:** 44 API cũ giữ nguyên mã, method, path và operationId. Schema cũ chỉ thêm trường tùy chọn hoặc thêm biến thể `oneOf`, nên dữ liệu mẫu của v1.1.1 vẫn hợp lệ. Vercel và Railway triển khai riêng nên luôn đưa backend lên trước giao diện.

## 2. API mới

| Mã | Method và path | operationId | Vai trò | Yêu cầu |
|---|---|---|---|---|
| API-45 | `POST /api/v1/media/uploads` | `createUpload` | Teacher | FR-EXM-08, FR-EXM-11, NFR-SEC-05, NFR-SEC-06, FR-AUTH-03 |
| API-46 | `POST /api/v1/media/{mediaId}/complete` | `completeUpload` | Teacher / Student | FR-EXM-08, FR-TAKE-15, NFR-SEC-06, NFR-TIME-03, FR-AUTH-03 |
| API-47 | `GET /api/v1/media/{mediaId}/url` | `getMediaUrl` | Teacher / Student | NFR-SEC-05, FR-TAKE-11, FR-GRD-09, FR-GRD-10, FR-GRD-11, FR-AUTH-03 |
| API-48 | `PUT /api/v1/attempts/{attemptId}/playback` | `savePlayback` | Student | FR-TAKE-12, NFR-REL-05 |
| API-49 | `POST /api/v1/attempts/{attemptId}/recordings` | `registerRecording` | Student | FR-TAKE-15, NFR-TIME-03, NFR-SEC-06 |
| API-50 | `GET /api/v1/attempts/{attemptId}/speaking-submission` | `getSpeakingSubmission` | Teacher | FR-GRD-10, FR-TAKE-15 |
| API-51 | `PUT /api/v1/attempts/{attemptId}/speaking-grade` | `saveSpeakingDraft` | Teacher | FR-GRD-10, FR-GRD-11 |
| API-52 | `POST /api/v1/attempts/{attemptId}/speaking-grade/publish` | `publishSpeakingGrade` | Teacher | FR-GRD-11 |

Cả 8 API là MUST. API-45 đến 47 thuộc nhóm mới `MediaApi`, do `MediaManagement` xử lý.

### API-45 — `POST /api/v1/media/uploads`

Teacher sở hữu đề và đề chưa khóa. Tạo bản ghi file ở trạng thái `PENDING_UPLOAD` rồi trả link tải lên. Trình duyệt gửi file thẳng tới kho riêng tư. File không được xác nhận sẽ bị dọn sau 24 giờ.

**Request** — `CreateUploadInput`

```json
{
  "examId": "10000000-0000-4000-8000-000000000018",
  "purpose": "EXAM_AUDIO",
  "fileName": "part-1.mp3",
  "mimeType": "audio/mpeg",
  "sizeBytes": 4194304
}
```

**201** — `UploadTicket`

```json
{
  "data": {
    "media": {
      "mediaId": "10000000-0000-4000-8000-000000000045",
      "kind": "EXAM_AUDIO",
      "status": "PENDING_UPLOAD",
      "mimeType": "audio/mpeg",
      "sizeBytes": 4194304,
      "durationMs": null
    },
    "uploadUrl": "https://storage.example.test/upload/signed",
    "uploadMethod": "PUT",
    "uploadExpiresAt": "2027-01-04T04:00:00Z",
    "maxSizeBytes": 52428800
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`; 409 `EXAM_LOCKED`; 422 `VALIDATION_ERROR`, `UNSUPPORTED_MEDIA`, `FILE_TOO_LARGE`.

### API-46 — `POST /api/v1/media/{mediaId}/complete`

Chỉ người đã tải lên. Server đọc file trong kho, kiểm tra loại, dung lượng và thời lượng thật rồi chuyển sang `READY`. Gọi lại với file đã `READY` trả cùng kết quả. Bản ghi tới sau giờ kết thúc + 15 phút nhận `409 RECORDING_LATE` và không được tính vào bài.

**200** — `MediaView`

```json
{
  "data": {
    "mediaId": "10000000-0000-4000-8000-000000000045",
    "kind": "EXAM_AUDIO",
    "status": "READY",
    "mimeType": "audio/mpeg",
    "sizeBytes": 4194304,
    "durationMs": 420000
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`; 409 `FILE_NOT_UPLOADED`, `RECORDING_LATE`; 422 `VALIDATION_ERROR`, `UNSUPPORTED_MEDIA`, `FILE_TOO_LARGE`.

### API-47 — `GET /api/v1/media/{mediaId}/url`

Link có hạn tối đa 10 phút. Audio và hình của đề: Teacher sở hữu đề; Student đang có lượt làm mở với đề đó, hoặc đã nộp bài và đã qua deadline + 30 giây. Bản ghi: Student đã thu và Teacher sở hữu lớp. Người khác nhận 404 nên không biết file có tồn tại.

**200** — `MediaUrlView`

```json
{
  "data": {
    "mediaId": "10000000-0000-4000-8000-000000000045",
    "url": "https://storage.example.test/object/signed",
    "expiresAt": "2027-01-04T02:10:00Z"
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`; 409 `MEDIA_NOT_READY`; 422 `VALIDATION_ERROR`.

### API-48 — `PUT /api/v1/attempts/{attemptId}/playback`

Lượt làm Listening đang mở của chính Student. Server giữ vị trí xa nhất của từng part, không lùi lại; phản hồi luôn là giá trị đang lưu. Trình duyệt gửi khoảng 5 giây một lần khi audio đang phát.

**Request** — `PlaybackInput`

```json
{
  "sectionId": "10000000-0000-4000-8000-000000000061",
  "positionMs": 180000,
  "completed": false
}
```

**200** — `PlaybackView`

```json
{
  "data": {
    "sectionId": "10000000-0000-4000-8000-000000000061",
    "positionMs": 180000,
    "completed": false
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`, `FEATURE_DISABLED`; 409 `ATTEMPT_CLOSED`, `ATTEMPT_EXPIRED`; 422 `VALIDATION_ERROR`, `WRONG_EXAM_SKILL`.

### API-49 — `POST /api/v1/attempts/{attemptId}/recordings`

Lượt làm Speaking của chính Student, mỗi câu một bản ghi, không thu lại. Nhận khi lượt làm còn mở, chậm nhất giờ kết thúc + 30 giây, và chỉ với bản ghi dừng trước giờ kết thúc. Trình duyệt đăng ký mọi bản ghi trước khi nộp bài. Cùng `clientRecordingId` trả lại cùng file; mã khác cho cùng câu nhận `409 RECORDING_EXISTS`.

**Request** — `RegisterRecordingInput`

```json
{
  "clientRecordingId": "10000000-0000-4000-8000-000000000070",
  "questionId": "10000000-0000-4000-8000-000000000062",
  "mimeType": "audio/webm",
  "sizeBytes": 720000,
  "durationMs": 42000,
  "anchorToken": "opaque-example-token",
  "elapsedMs": 95000
}
```

**201** — `UploadTicket`

```json
{
  "data": {
    "media": {
      "mediaId": "10000000-0000-4000-8000-000000000049",
      "kind": "RECORDING",
      "status": "PENDING_UPLOAD",
      "mimeType": "audio/webm",
      "sizeBytes": 720000,
      "durationMs": 42000
    },
    "uploadUrl": "https://storage.example.test/upload/signed",
    "uploadMethod": "PUT",
    "uploadExpiresAt": "2027-01-04T04:00:00Z",
    "maxSizeBytes": 10485760
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`, `FEATURE_DISABLED`; 409 `ATTEMPT_CLOSED`, `GRACE_EXPIRED`, `RECORDING_EXISTS`; 422 `VALIDATION_ERROR`, `WRONG_EXAM_SKILL`, `UNSUPPORTED_MEDIA`, `FILE_TOO_LARGE`.

### API-50 — `GET /api/v1/attempts/{attemptId}/speaking-submission`

Teacher sở hữu lớp, bài Speaking đã nộp. Trả mọi câu hỏi kèm trạng thái bản ghi và điểm hiện có. Nghe bản ghi qua API-47.

**200** — `TeacherSpeakingDto`

```json
{
  "data": {
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "answers": [
      {
        "question": {
          "questionId": "10000000-0000-4000-8000-000000000062",
          "number": 1,
          "text": "What do you do in your free time?",
          "cueCard": null,
          "prepSeconds": 0,
          "maxAnswerSeconds": 45
        },
        "partNumber": 1,
        "recording": {
          "questionId": "10000000-0000-4000-8000-000000000062",
          "mediaId": "10000000-0000-4000-8000-000000000049",
          "status": "READY",
          "durationMs": 42000
        }
      }
    ],
    "recordingsPendingUntil": null,
    "gradeStatus": null,
    "criteria": [],
    "overallBand": null
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`, `FEATURE_DISABLED`; 409 `ATTEMPT_NOT_SUBMITTED`; 422 `VALIDATION_ERROR`, `WRONG_EXAM_SKILL`.

### API-51 — `PUT /api/v1/attempts/{attemptId}/speaking-grade`

Teacher sở hữu lớp. Lưu nháp, được phép thiếu tiêu chí. Student vẫn chỉ thấy Đã nộp.

**Request** — `SpeakingDraftInput`

```json
{
  "scores": [
    {
      "criterion": "FC",
      "score": 6.5,
      "comment": "Example feedback"
    },
    {
      "criterion": "LR",
      "score": 6.5,
      "comment": "Example feedback"
    },
    {
      "criterion": "GRA",
      "score": 6,
      "comment": "Example feedback"
    },
    {
      "criterion": "P",
      "score": 6,
      "comment": "Example feedback"
    }
  ]
}
```

**200** — `SpeakingGradeView`

```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000002",
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "graderId": "10000000-0000-4000-8000-000000000003",
    "status": "DRAFT",
    "criteria": [
      {
        "criterion": "FC",
        "score": 6.5,
        "comment": "Example feedback"
      },
      {
        "criterion": "LR",
        "score": 6.5,
        "comment": "Example feedback"
      },
      {
        "criterion": "GRA",
        "score": 6,
        "comment": "Example feedback"
      },
      {
        "criterion": "P",
        "score": 6,
        "comment": "Example feedback"
      }
    ],
    "overallBand": 6.5,
    "updatedAt": "2027-01-04T02:00:00Z",
    "publishedAt": null
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`, `FEATURE_DISABLED`; 409 `ATTEMPT_NOT_SUBMITTED`, `GRADE_ALREADY_PUBLISHED`; 422 `VALIDATION_ERROR`, `WRONG_EXAM_SKILL`, `INVALID_RUBRIC`.

### API-52 — `POST /api/v1/attempts/{attemptId}/speaking-grade/publish`

Teacher sở hữu lớp. Cần đủ 4 điểm và không còn bản ghi đang chờ (BR-GRD-11). Band là trung bình FC, LR, GRA, P, làm tròn như Writing. Điểm, kết quả lượt làm và audit ghi trong một transaction. Không sửa sau công bố.

Cần header `Idempotency-Key`.

**Request** — `SpeakingPublishInput`

```json
{
  "scores": [
    {
      "criterion": "FC",
      "score": 6.5,
      "comment": "Example feedback"
    },
    {
      "criterion": "LR",
      "score": 6.5,
      "comment": "Example feedback"
    },
    {
      "criterion": "GRA",
      "score": 6,
      "comment": "Example feedback"
    },
    {
      "criterion": "P",
      "score": 6,
      "comment": "Example feedback"
    }
  ]
}
```

**200** — `SpeakingGradeView`

```json
{
  "data": {
    "id": "10000000-0000-4000-8000-000000000002",
    "attemptId": "10000000-0000-4000-8000-000000000001",
    "graderId": "10000000-0000-4000-8000-000000000003",
    "status": "PUBLISHED",
    "criteria": [
      {
        "criterion": "FC",
        "score": 6.5,
        "comment": "Example feedback"
      },
      {
        "criterion": "LR",
        "score": 6.5,
        "comment": "Example feedback"
      },
      {
        "criterion": "GRA",
        "score": 6,
        "comment": "Example feedback"
      },
      {
        "criterion": "P",
        "score": 6,
        "comment": "Example feedback"
      }
    ],
    "overallBand": 6.5,
    "updatedAt": "2027-01-04T02:00:00Z",
    "publishedAt": "2027-01-04T02:05:00Z"
  }
}
```

**Lỗi riêng:** 404 `NOT_FOUND`, `FEATURE_DISABLED`; 409 `ATTEMPT_NOT_SUBMITTED`, `GRADE_ALREADY_PUBLISHED`, `IDEMPOTENCY_CONFLICT`, `RECORDINGS_PENDING`; 422 `VALIDATION_ERROR`, `WRONG_EXAM_SKILL`, `INVALID_RUBRIC`.

## 3. API thay đổi nội dung

| API | Thay đổi |
|---|---|
| API-18 | `skill` nhận thêm `LISTENING`, `SPEAKING`. Cờ của kỹ năng đang tắt thì trả `404 FEATURE_DISABLED` sau khi xác thực. |
| API-19 | Thêm `minDurationMinutes` để form giao bài điền sẵn thời lượng. |
| API-20 | Trả `listeningParts`, `speakingParts`, hoặc `tasks` cho Writing. |
| API-21 | Nhận `tasks`, `listeningParts` hoặc `speakingParts`. File được gắn phải `READY`, thuộc đúng đề và đúng loại. |
| API-22 | Luật xuất bản theo BR-EXM-11 và BR-EXM-12; `details` liệt kê mọi phần lỗi. |
| API-24 | Thời lượng ngắn hơn mức tối thiểu: `422 DURATION_TOO_SHORT`. Đề Listening chưa có bảng band: `503 LISTENING_CONFIG_UNAVAILABLE`. |
| API-28 | Đề an toàn theo từng kỹ năng; thêm `playbacks` và `recordings` để khôi phục. Còn ít thời gian hơn mức tối thiểu: `409 SHORTENED_TIME_CONFIRMATION` cho tới khi gửi `acceptShortened: true`. |
| API-30 | Chấm Listening ngay. Speaking thành `SUBMITTED`; bản ghi đã đăng ký nhưng chưa tới không chặn nộp. |
| API-32 | Thêm `prompt`, `minWords` và `tasks`. |
| API-33, 34 | Đề chỉ có Task 2 gửi `scores` như cũ. Đề có Task 1 gửi `tasks`; Task 1 dùng TA thay TR. Band chung có trọng số, làm tròn một lần (BR-GRD-12). |
| API-35 | Thêm kết quả Listening, Speaking, điểm từng task Writing và metadata hiển thị tùy chọn cho màn `hs-ket-qua` (`examTitle`, `className`, `targetBand`, `submittedAt`, `elapsedMinutes`, `reviewAvailableAt`). |
| API-36 | Dùng cho cả Listening, giữ tên `reading-review`. Thêm `studentAnswerLabel`, `correctAnswerLabels` và `listeningParts` (transcript, audio). Với Reading (`CR-11`): trả ngay sau khi nộp & chấm (`submitted` + `graded`), không chờ deadline; với Listening (`BR-GRD-08`): vẫn chỉ trả sau deadline + 30 giây. |
| API-37 | Luôn lấy bài Task 2. Đề chỉ có Task 1: `422 WRONG_EXAM_SKILL`. |

API-25, 26 và 41 không đổi cấu trúc, chỉ có thêm giá trị `LISTENING` và `SPEAKING` ở trường `skill`. API-19 và API-24 không nằm trong danh sách thay đổi ở bản nháp PO đã duyệt; hai API này được thêm để đáp ứng BR-ASG-09 và BR-GRD-07.

Với đề Writing, các trường cũ ở cấp ngoài (`prompt`, `minWords`, `essay`, `criteria`, `publishedCriteria`) lặp lại Task 2, hoặc task duy nhất của đề.

## 4. Mã lỗi mới

| HTTP | Mã | Khi nào |
|---|---|---|
| 409 | `SHORTENED_TIME_CONFIRMATION` | Bắt đầu Listening hoặc Speaking khi thời gian còn lại ngắn hơn mức tối thiểu |
| 409 | `FILE_NOT_UPLOADED` | Xác nhận khi file chưa có trong kho |
| 409 | `MEDIA_NOT_READY` | Xin link của file chưa xác nhận hoặc đã xóa |
| 409 | `RECORDING_EXISTS` | Câu hỏi đã có bản ghi khác |
| 409 | `RECORDING_LATE` | File tới sau giờ kết thúc + 15 phút |
| 409 | `RECORDINGS_PENDING` | Công bố Speaking khi còn bản ghi đang chờ |
| 422 | `DURATION_TOO_SHORT` | Thời lượng giao bài ngắn hơn mức tối thiểu |
| 422 | `UNSUPPORTED_MEDIA`, `FILE_TOO_LARGE` | Loại hoặc dung lượng file không hợp lệ |
| 503 | `LISTENING_CONFIG_UNAVAILABLE` | Chưa có bảng band Listening cho số câu của đề |

## 5. Quy tắc bảo mật

- Transcript và đáp án không có trong API-28, 30, 31 và 35 ở mọi thời điểm. Với Reading (`CR-11`), API-36 chỉ trả cho chủ bài sau khi Attempt đã `submitted` và `graded` (chặn khi `in_progress` bằng `409 ATTEMPT_NOT_SUBMITTED`); với Listening (`BR-GRD-08`), API-36 chỉ trả sau deadline + 30 giây (`409 REVIEW_NOT_AVAILABLE` trước mốc).
- Không API nào trả khóa lưu trữ của file. Link tải lên của Supabase [có hạn cố định 2 giờ](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl), nên mốc 15 phút của bản ghi được kiểm tra ở API-46.
- Dữ liệu file đi thẳng giữa trình duyệt và kho, không qua `/api`, nên giới hạn 4 MiB mỗi yêu cầu của backend không đổi.

## 6. Chưa chốt

- Band Listening cho bài đúng 0–10 câu (BR-GRD-07). API-30 không chấm được trường hợp này cho tới khi PO cung cấp bảng.
- Loại file bản ghi (`mimeType` của API-49) chốt sau T-060.
- Sequence Diagram v1.2 (SEQ-21 đến 24) và sơ đồ lớp của từng kỹ năng được vẽ trong task backend của kỹ năng đó.
- Schema cho dạng câu mới (FR-EXM-12, 13, 14) và phần giải thích (FR-GRD-14) sẽ thêm khi PO kéo spec 014 vào sprint.

## 7. Kiểm tra tĩnh

52 operationId và 52 mã API không trùng; 147 schema. Toàn bộ ví dụ trong file v1.2 hợp lệ với schema, và toàn bộ ví dụ của v1.1.1 cũng hợp lệ với schema v1.2. File OpenAPI đạt kiểm tra đặc tả bằng Redocly CLI. Chưa có kiểm thử với bản đang chạy vì phần mới chưa được viết.
