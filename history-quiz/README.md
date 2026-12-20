# Hành trình lịch sử

Ứng dụng trắc nghiệm lịch sử Kết nối tri thức với cuộc sống, xây dựng bằng HTML/CSS/Vanilla JavaScript và Vite.

## Chạy

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Trạng thái dữ liệu

`src/data/` là nguồn dữ liệu duy nhất được ứng dụng sử dụng. Lớp 6 hiện có 20 bài Lịch sử và dữ liệu câu hỏi cho bài 1–20; dữ liệu Địa lý và các lớp khác chưa được trích xuất. Ứng dụng không đọc hoặc đồng bộ dữ liệu từ thư mục bên ngoài `src/data/`.

## Cấu hình dữ liệu

### Curriculum

Mục lục và phân môn được khai báo trực tiếp tại `src/data/curriculum.json`. Lớp 6–9 dùng `subjects: ["lich-su", "dia-ly"]`, lớp 10–12 dùng `subjects: ["lich-su"]`. Mỗi bài có trường `subject` trùng một trong các phân môn của lớp. Ví dụ:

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
        "source": "Mục lục sách đã xác minh"
      }
    ]
  }
}
```

`lessonNumber` là số thứ tự bài trong sách. Không tạo bài hoặc tên bài nếu chưa đối chiếu nguồn.

### Ngân hàng câu hỏi

Mỗi bài có một file riêng theo lớp và phân môn, ví dụ `src/data/questions/grade6/lich-su/lop-6-lich-su-bai-1.json`. File là mảng câu hỏi:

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
    "options": ["A", "B", "C", "D"],
    "correctAnswer": 0,
    "explanation": "Giải thích đáp án.",
    "source": "",
    "verified": true
  }
]
```

Điều kiện chạy:

- `grade` trùng lớp của file.
- `subject` trùng phân môn của thư mục (`lich-su` hoặc `dia-ly`).
- `lessonId` trùng `lessonNumber` trong curriculum.
- `textbook` bắt buộc là `KNTT`.
- `options` có đúng 4 phần tử.
- `correctAnswer` nằm trong khoảng `0`–`3`.
- `verified` bắt buộc là `true`.
- `source` là tùy chọn; có thể là chuỗi rỗng hoặc bỏ trường này.
- Mục tiêu quản trị mỗi bài là 20 câu: 10 nhận biết, 6 thông hiểu, 4 vận dụng. Các cảnh báo tiến độ không tự sửa hoặc xóa dữ liệu hiện có.

### Cập nhật và nạp dữ liệu

```bash
npm run update:data
npm run dev
```

`npm run dev` và `npm run build` tự chạy script cập nhật metadata từ `src/data/`: tính lại số câu hợp lệ theo lớp/phân môn trong curriculum và phiên bản dữ liệu. Khi thêm lớp hoặc bài, cập nhật `src/data/curriculum.json` và tạo file theo quy ước `src/data/questions/gradeN/{lich-su|dia-ly}/lop-{lớp}-{phân-môn}-bai-{bài}.json`.

QuestionService dùng `import.meta.glob` với import động; trang danh sách chỉ dùng số lượng trong curriculum. Tệp câu hỏi của một bài chỉ được tải khi mở modal luyện tập bài đó; ôn tập khoảng bài chỉ tải các file trong phạm vi. Các bài chưa có dữ liệu hiện số câu 0 và bị khóa.

## Route SPA

- `/`
- `/grade/:grade` (chọn phân môn ở lớp 6–9; vào Lịch sử ở lớp 10–12)
- `/grade/:grade/:subject` (danh sách bài)
- `/grade/:grade/:subject/bai-:lesson` (quiz theo bài)
- `/grade/:grade/:subject/on-tap` (quiz ôn tập)
- `/result`
- `/*` hiển thị trang Không tìm thấy

## Quản trị học liệu

Mở quản trị từ Header hoặc truy cập `/#/admin`. Đăng nhập bằng username `admin`, password `123456`; phiên đăng nhập chỉ tồn tại trong tab trình duyệt. Admin gồm các màn hình tổng quan, chương trình học, bài học, ngân hàng câu hỏi, kiểm tra học liệu, cấu hình thư mục và xuất bản dữ liệu. Điều hướng Admin dùng hash route để giữ Student Portal và hỗ trợ refresh trên GitHub Pages:

- `/#/admin`
- `/#/admin/curriculum`
- `/#/admin/lessons/:grade`
- `/#/admin/questions`
- `/#/admin/validation`
- `/#/admin/settings/data`
- `/#/admin/publish`

Trên Chrome/Edge ở localhost, vào **Cấu hình thư mục** và chọn đúng `history-quiz/src/data`. Khi chưa kết nối, dữ liệu chỉ đọc; thao tác thêm/sửa/xóa được khóa. Sau khi kết nối, câu hỏi được ghi trực tiếp vào tệp `lop-{lớp}-{phân-môn}-bai-{bài}.json`, số lượng trong `curriculum.json` và `dataVersion.json` được cập nhật. Trang kiểm tra xem nguồn trống là cảnh báo; nguồn vẫn là trường tùy chọn trong Question Editor.

Trang Xuất bản hiển thị lệnh Git để sao chép; ứng dụng không tự commit hoặc push.

**Lưu ý bảo mật:** thông tin đăng nhập được kiểm tra ở frontend nên chỉ phù hợp công cụ nội bộ/local. Không triển khai trang này lên website công khai nếu cần kiểm soát truy cập thực sự.
