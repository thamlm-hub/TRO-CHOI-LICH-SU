# Hành trình lịch sử

Ứng dụng trắc nghiệm lịch sử dành cho học sinh lớp 6 đến lớp 12, được xây dựng theo kiến trúc SPA bằng Vite, HTML5, CSS3, Vanilla JavaScript và ES Modules.

Nguồn sách mục tiêu: **Kết nối tri thức với cuộc sống**, Nhà xuất bản Giáo dục Việt Nam, Chương trình GDPT 2018.

## Cấu trúc dự án

Mã nguồn chính nằm trong thư mục `history-quiz/`:

```text
history-quiz/
├── index.html
├── package.json
├── vite.config.js
├── public/
│   ├── images/
│   └── icons/
└── src/
    ├── router/
    ├── pages/
    ├── components/
    ├── data/
    ├── services/
    ├── store/
    ├── utils/
    └── styles/
```

Mỗi page và component tái sử dụng đều có file JavaScript và CSS riêng.

## Chạy ứng dụng

```bash
cd history-quiz
npm install
npm run dev
```

Sau đó mở địa chỉ do Vite cung cấp, mặc định là `http://localhost:4173`.

## Build và xem bản build

```bash
cd history-quiz
npm run build
npm run preview
```

Thư mục `history-quiz/dist/` là bản build sản xuất.

## SPA Routing

Student Portal sử dụng History API với các route:

- `/` — Trang chủ
- `/grade/:grade` — Chọn phân môn với lớp 6–9; hiển thị danh sách bài Lịch sử với lớp 10–12
- `/grade/:grade/:subject` — Danh sách bài theo phân môn (`lich-su`, `dia-ly`)
- `/grade/:grade/:subject/bai-:lesson` — Làm quiz của bài
- `/grade/:grade/:subject/on-tap` — Làm quiz ôn tập nhiều bài
- `/grade/:grade/:subject/bai-:lesson` — Luyện tập theo một bài
- `/grade/:grade/:subject/on-tap` — Luyện tập theo khoảng bài
- `/result` — Kết quả
- `/*` — Trang không tìm thấy

Vite được cấu hình `appType: "spa"` và có `_redirects` để hỗ trợ refresh route trên môi trường phù hợp.

## Quản lý câu hỏi

Admin Portal dùng hash route để chạy ổn định trên GitHub Pages:

- `/#/admin` — Tổng quan
- `/#/admin/curriculum` — Chương trình học
- `/#/admin/lessons/:grade` — Quản lý bài học
- `/#/admin/questions` — Ngân hàng câu hỏi
- `/#/admin/validation` — Kiểm tra học liệu
- `/#/admin/settings/data` — Cấu hình thư mục
- `/#/admin/publish` — Hướng dẫn xuất bản

Tài khoản local: `admin` / `123456`. Trên Chrome/Edge ở localhost, kết nối thư mục `history-quiz/src/data` trong Cấu hình thư mục để mở quyền CRUD. Thao tác ghi cập nhật đúng JSON bài học, số câu trong curriculum và `dataVersion.json`. Nguồn kiểm chứng vẫn là tùy chọn.

Đây là xác thực frontend-only, không an toàn để bảo vệ website public.

## Nguồn và trạng thái dữ liệu

Mục lục và ngân hàng câu hỏi ứng dụng đều nằm trong `history-quiz/src/data/`. Lệnh `npm run update:data` (tự chạy trước dev/build) chỉ tính lại số câu hợp lệ và phiên bản dữ liệu từ thư mục này; không đọc hoặc ghi thư mục `dataset/`.

Lớp 6 có 20 bài Lịch sử và câu hỏi cho bài 1–20; các mục lục Địa lý và lớp 7–12 sẽ hiển thị khi dữ liệu được bổ sung, không tạo nội dung giả. File câu hỏi có dạng `history-quiz/src/data/questions/grade6/lich-su/lop-6-lich-su-bai-1.json`. Câu hỏi chỉ được chơi khi đúng lớp, phân môn, bài, bộ sách, phiên bản và đủ điều kiện xác minh. Các bài thiếu tệp không thể bắt đầu.

## Cấu hình dữ liệu

### 1. Danh mục bài học

Khai báo danh sách bài và phân môn trực tiếp trong `history-quiz/src/data/curriculum.json`. Lớp 6–9 dùng `subjects: ["lich-su", "dia-ly"]`; lớp 10–12 dùng `subjects: ["lich-su"]`. Mỗi mục bài có `subject` tương ứng và phải dùng tên đã đối chiếu từ mục lục sách.

```json
{
  "6": {
    "grade": 6,
    "textbook": "Lịch sử và Địa lí 6",
    "series": "Kết nối tri thức với cuộc sống",
    "edition": "2026",
    "subjects": ["lich-su", "dia-ly"],
    "lessons": [
      {
        "id": "6-1",
        "grade": 6,
        "subject": "lich-su",
        "lessonNumber": 1,
        "title": "Tên bài đã đối chiếu",
        "verified": true,
        "source": "Mục lục KNTT - Lịch sử và Địa lí 6"
      }
    ]
  }
}
```

Các trường bắt buộc:

- `grade`: số nguyên từ 6 đến 12.
- `textbook`: tên sách chính xác.
- `series`: `Kết nối tri thức với cuộc sống`.
- `edition`: `"2026"` cho các lớp có bản chỉnh sửa 2026; lớp 11–12 dùng giá trị phiên bản thực tế đã xác minh.
- `lessons`: mảng bài theo thứ tự tăng dần.
- `lessonNumber`: số thứ tự bài trong sách.
- `verified`: chỉ `true` khi tên bài đã được đối chiếu nguồn.

### 2. Ngân hàng câu hỏi

Mỗi phân môn/lớp có thư mục riêng; file lịch sử lớp 6 có dạng `history-quiz/src/data/questions/grade6/lich-su/lop-6-lich-su-bai-1.json`, còn file địa lý đặt tại `history-quiz/src/data/questions/grade6/dia-ly/lop-6-dia-ly-bai-1.json`.

```json
[
  {
    "id": "HIS-6-001-001",
    "grade": 6,
    "subject": "lich-su",
    "lessonId": 1,
    "textbook": "KNTT",
    "edition": "2026",
    "difficulty": "recognition",
    "question": "Nội dung câu hỏi đã kiểm chứng",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "correctAnswer": 0,
    "explanation": "Giải thích vì sao đáp án đúng.",
    "source": "",
    "verified": true
  }
]
```

Các quy tắc bắt buộc:

- `id`: duy nhất toàn bộ ứng dụng, gợi ý dạng `HIS-{lớp}-{bài}-{số câu}`.
- `grade`: phải trùng lớp chứa câu hỏi.
- `lessonId`: phải trùng `lessonNumber` trong `curriculum.json`.
- `textbook`: bắt buộc là `"KNTT"`.
- `options`: đúng 4 phương án.
- `correctAnswer`: chỉ số từ `0` đến `3`.
- `verified`: bắt buộc `true` mới được `QuestionService` nhận.
- `source`: ghi nguồn thực tế đã kiểm chứng, không ghi “mẫu” hoặc “giả định”.
- Mục tiêu quản trị mỗi bài là 20 câu: 10 nhận biết, 6 thông hiểu, 4 vận dụng. Trang kiểm tra chỉ cảnh báo thiếu/chưa đạt; không tự sửa nội dung.

### 3. Khi nào dữ liệu chạy

Sau khi khai báo bài và câu:

1. Mở đúng trang lớp: `/grade/6`.
2. LessonCard chỉ kích hoạt nếu bài có ít nhất một câu hợp lệ.
3. Modal hiển thị số câu hợp lệ và cho chọn 5, 10 hoặc tất cả.
4. Bài chỉ nên được công bố hoàn chỉnh khi có 20 câu đã xác minh và đạt phân bổ mục tiêu 10/6/4.
5. Giữ đúng quy ước tên file `lop-{lớp}-{phân-môn}-bai-{bài}.json`; `subject`, `textbook`, `grade`, `lessonId` và `verified` phải khớp dữ liệu.

## Kiểm tra

```bash
cd history-quiz
npm run build
```

Build hiện tại đã thành công bằng Vite./
