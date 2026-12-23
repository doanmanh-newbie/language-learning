# Giấy phép & Nguồn Asset — HánFlash Saga Map

Mọi tài nguyên hình ảnh và biểu tượng được dùng trên màn **Hành trình (Saga Map)** đều thuộc cùng một phong cách **vector phẳng 2D sạch**, có nguồn gốc và giấy phép rõ ràng, không dùng asset không rõ bản quyền và không trộn pixel art / 3D.

| Nhóm Asset | Đường dẫn trong dự án | Nguồn gốc | Giấy phép | Ghi chú sử dụng |
| :--- | :--- | :--- | :--- | :--- |
| **Thư viện cảnh vật & Linh vật Gấu trúc HánFlash** | `shared/journey/journey-art.js` | Tự thiết kế nội bộ cho dự án HánFlash (vector SVG thuần) | MIT / Bản quyền dự án HánFlash | Linh vật Gấu trúc (`panda()` với mũ trường học, kính đại học, thẻ văn phòng) và 26 công trình/cảnh vật Trung Hoa (`school`, `library`, `pagoda`, `bamboo`, `lantern`, `ginkgo`, `blossom`, `bus`, `meetingRoom`, `cloud`, `tree`, `bush`...) |
| **Phosphor Icons (Duotone — 30 icon chọn lọc)** | `zh/js/journey-icons.js` | [Phosphor Icons Core](https://github.com/phosphor-icons/core) (Copyright © 2023 Phosphor Icons) | **MIT License** | Dùng cho icon chủ đề & fallback an toàn khi cảnh vật không nạp được |
| **4 Tranh minh họa Thế giới (WebP)** | `zh/img/worlds/w1.webp` .. `w4.webp` | Bộ minh họa nội bộ của HánFlash (sao từ `design/hanh-trinh/img/`) | Bản quyền dự án HánFlash | Ảnh thu nhỏ vignette trong thẻ đầu chặng, tải lazy kèm fallback SVG |
| **Biểu tượng UI chuẩn (Khóa, Tích, Sao, Vị trí)** | Inline SVG trong `zh/js/journey.js` | Tự viết hình học tối giản (độ dày nét thống nhất `2.2–2.6px`) | Bản quyền dự án HánFlash | Trạng thái node (khóa, hoàn thành, ôn tập, cổng thử thách) và nút *"Về bài đang học"* |

## Ghi chú kiểm kê `gamedev-repos/`
- `awesome-gamedev`, `gamedev-free-resources`, `Free-Game-Dev-Assets`: chỉ là kho danh mục đường dẫn Markdown & ảnh thumbnail preview (không chép ảnh vào dự án).
- `GameAssetStudio`: yêu cầu GPU `12 GB+ VRAM` và Docker Desktop (máy hiện có `RTX 3050 Laptop 6 GB VRAM`) nên không cài Docker hay sinh ảnh bằng công cụ này.
- `Kenney UI Pack` & `Kenney Puzzle Pack 2` (`CC0-1.0`): trang `kenney.nl` bị timeout kết nối trực tiếp khi kiểm thử mạng, do đó dự án không dùng gương tải bên thứ ba chưa kiểm định mà giữ trọn bộ vector SVG thống nhất 100% nêu trên.
