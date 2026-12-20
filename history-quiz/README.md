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

Mục lục bài học và ngân hàng câu hỏi chưa được xác minh nên mặc định để trống. Không thêm dữ liệu bài hoặc câu hỏi chưa đối chiếu sách giáo khoa chính thức.

## Cấu hình dữ liệu

### Curriculum

Thêm bài đã đối chiếu vào `src/data/curriculum.json`. Ví dụ:

```json
{
  "6": {
    "grade": 6,
    "textbook": "Lịch sử và Địa lí 6",
    "series": "Kết nối tri thức với cuộc sống",
    "edition": "2026",
    "lessons": [
      {
        "id": "6-1",
        "grade": 6,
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

Mỗi file `src/data/questions/grade6.json` đến `grade12.json` là một mảng câu hỏi. Ví dụ:

```json
[
  {
    "id": "HIS-6-001-001",
    "grade": 6,
    "lessonId": 1,
    "textbook": "KNTT",
    "edition": "2026",
    "difficulty": "recognition",
    "question": "Nội dung câu hỏi đã kiểm chứng",
    "options": ["A", "B", "C", "D"],
    "correctAnswer": 0,
    "explanation": "Giải thích đáp án.",
    "source": "Nguồn đã kiểm chứng",
    "verified": true
  }
]
```

Điều kiện chạy:

- `grade` trùng lớp của file.
- `lessonId` trùng `lessonNumber` trong curriculum.
- `textbook` bắt buộc là `KNTT`.
- `options` có đúng 4 phần tử.
- `correctAnswer` nằm trong khoảng `0`–`3`.
- `verified` bắt buộc là `true`.
- Mỗi bài mục tiêu có 10 câu: 5 nhận biết, 3 thông hiểu, 2 vận dụng.

## Route SPA

- `/`
- `/grade/:grade`
- `/quiz/:grade/:lesson`
- `/quiz/:grade/range`
- `/result`
- `/*` hiển thị trang Không tìm thấy
