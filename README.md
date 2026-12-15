# FULL SCREEN CHECK — Mô phỏng Kiểm tra Trắc nghiệm

Trang web thuần HTML/CSS/JS mô phỏng bài kiểm tra trắc nghiệm trực tuyến, tập trung kiểm thử tính năng phát hiện thoát chế độ toàn màn hình và các cơ chế chống gian lận trên trình duyệt.

## Tính năng

Người dùng có thể bật/tắt linh hoạt từng chế độ ngay trên màn hình bắt đầu:

1. **Kiểm tra Toàn màn hình (Fullscreen Check)**
   - Tự động chuyển sang chế độ toàn màn hình khi bắt đầu làm bài.
   - Phát hiện sự kiện `fullscreenchange` khi người dùng thoát toàn màn hình (nhấn `Esc`, `F11`...).
   - Hiện hộp thoại cảnh báo chặn màn hình, ghi nhận vi phạm và yêu cầu bật lại toàn màn hình để tiếp tục.
2. **Phát hiện chuyển tab / mất focus**
   - Theo dõi `visibilitychange` và `window.blur` để phát hiện chuyển tab, thu nhỏ trình duyệt hoặc `Alt+Tab`.
3. **Chặn chuột phải, Copy/Paste & Phím tắt**
   - Chặn `contextmenu`, `copy`, `cut`, `paste` và các phím tắt như `F12`, `Ctrl+Shift+I/J/C`, `Ctrl+U/C/V/X/A`.
4. **Nhật ký vi phạm theo thời gian thực**
   - Hiển thị số lần vi phạm và chi tiết thời điểm từng vi phạm cả trong lúc làm bài lẫn màn hình kết quả.

## Cách chạy

- Mở trực tiếp file `index.html` bằng trình duyệt bất kỳ (Chrome, Edge, Firefox...).
- Hoặc bật **GitHub Pages** trên repository này để chạy trực tuyến.
