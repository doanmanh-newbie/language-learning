# Báo cáo lộ trình chi tiết HánFlash: HSK1–3, nhánh BCT và nhánh HSK4–9 (giao diện Tu Tiên)

Ngày lập: 2026-12-07. Phiên bản 1.0. Tài liệu kế hoạch sản phẩm, dành cho người làm nội dung, thiết kế và lập trình HánFlash (kể cả các AI hỗ trợ). Bản tóm tắt một trang: `docs/lo-trinh-ky-nang-hsk.md`.

<!-- pagebreak -->

## Mục lục

1. Tóm tắt điều hành
2. Khung chung: chuẩn thi, giả định, đơn vị thời gian
3. Thân chung HSK1→HSK3 theo từng tháng (tháng 1–14)
4. Nhánh A: BCT theo từng tháng (tháng 15–32)
5. Nhánh B: HSK4→HSK9 theo từng tháng và quý (tháng 15–66)
6. Hệ cảnh giới Tu Tiên cho BCT và HSK4 trở lên
7. Giao diện Tu Tiên: 3 phương án thiết kế để chọn
8. Tính năng cần làm và thứ tự ưu tiên
9. Chỉ số đo lường và rủi ro
10. Phụ lục: bảng tra nhanh và nguồn

<!-- pagebreak -->

## 1. Tóm tắt điều hành

HánFlash nên dẫn người học Việt đi một thân chung 14 tháng (HSK1→HSK3, ba thế giới Trường học, Đại học, Văn phòng), sau đó rẽ một trong hai nhánh. Nhánh A (BCT, tiếng Trung thương mại) xong sau tháng 32, tức 2 năm 8 tháng. Nhánh B (HSK4→HSK9) xong sau tháng 66, tức 5 năm 6 tháng. Từ lúc rẽ nhánh, giao diện đổi sang thế giới Tu Tiên: mỗi cấp thi là một cảnh giới (Luyện Khí, Trúc Cơ, Kim Đan, Nguyên Anh, Hóa Thần, Đại Thừa), mỗi kỳ thi thử là một lần Độ Kiếp.

Ba quyết định chính của báo cáo:

1. **Thời gian chỉ tính bằng tháng và năm.** App không đếm phút; tiến độ đo bằng lượng từ đã nhớ ổn định, số bài qua, và kết quả thi thử. "Tu vi" của người học hiển thị dạng "1 năm 7 tháng".
2. **Cảnh giới dùng chung cho cả hai nhánh.** BCT(A) và HSK4 đều là Luyện Khí; người học đổi nhánh giữ nguyên cảnh giới, chỉ đổi "tông môn" (Thương Minh cho BCT, Văn Uyên cho HSK).
3. **Năm kỹ năng là ngũ hành.** Nghe = Thủy, Nói = Hỏa, Đọc = Mộc, Viết = Kim, Dịch = Thổ. "Linh căn" của người học là biểu đồ năm kỹ năng; kỹ năng yếu nhất được app đề xuất luyện trước.

| Chặng | Tháng | Thời điểm cuối chặng | Thế giới / Cảnh giới | Từ tích luỹ |
| --- | --- | --- | --- | --- |
| HSK1 | 1–3 | 3 tháng | Trường học | 500 |
| HSK2 | 4–7 | 7 tháng | Đại học | 1.272 |
| HSK3 | 8–14 | 1 năm 2 tháng | Văn phòng | 2.245 |
| BCT(A) | 15–17 | 1 năm 5 tháng | Thương Minh · Luyện Khí | khoảng 2.600 |
| BCT(B) phần 1 | 18–24 | 2 năm | Thương Minh · Trúc Cơ | khoảng 3.300 |
| BCT(B) phần 2 + Nói | 25–32 | 2 năm 8 tháng | Thương Minh · Kim Đan | khoảng 4.000 |
| HSK4 | 15–19 | 1 năm 7 tháng | Văn Uyên · Luyện Khí | 3.245 |
| HSK5 | 20–27 | 2 năm 3 tháng | Văn Uyên · Trúc Cơ | 4.316 |
| HSK6 | 28–36 | 3 năm | Văn Uyên · Kim Đan | 5.456 |
| HSK7–9 phần 1 | 37–46 | 3 năm 10 tháng | Văn Uyên · Nguyên Anh | khoảng 7.300 |
| HSK7–9 phần 2 | 47–56 | 4 năm 8 tháng | Văn Uyên · Hóa Thần | khoảng 9.200 |
| HSK7–9 phần 3 | 57–66 | 5 năm 6 tháng | Văn Uyên · Đại Thừa; thi thật = Độ Kiếp phi thăng | 11.092 |

Những việc cần làm sớm nhất (chi tiết ở mục 8): thi thử đúng format, kiểm tra đầu vào và nhảy cóc, trang lộ trình theo tháng/năm, mở rộng nội dung HSK3, và bộ khung giao diện Tu Tiên (chọn 1 trong 3 phương án ở mục 7).

<!-- pagebreak -->

## 2. Khung chung

### 2.1. Chuẩn thi dùng làm thước đo

**HSK 3.0** (chuẩn 2021) có 9 cấp chia 3 bậc: sơ cấp (1–3), trung cấp (4–6), cao cấp (7–9). Cấp 7–9 thi chung một bài, điểm quyết định đạt cấp 7, 8 hay 9. Lượng kiến thức tích luỹ theo cấp:

| Cấp | Âm tiết | Chữ | Từ | Điểm ngữ pháp | Bậc |
| --- | --- | --- | --- | --- | --- |
| 1 | 269 | 300 | 500 | 48 | Sơ cấp |
| 2 | 468 | 600 | 1.272 | 129 | Sơ cấp |
| 3 | 608 | 900 | 2.245 | 210 | Sơ cấp |
| 4 | 724 | 1.200 | 3.245 | 286 | Trung cấp |
| 5 | 822 | 1.500 | 4.316 | 357 | Trung cấp |
| 6 | 908 | 1.800 | 5.456 | 424 | Trung cấp |
| 7–9 | 1.110 | 3.000 | 11.092 | 572 | Cao cấp |

**BCT** (Business Chinese Test) gồm ba bài thi độc lập:

| Bài | Đối tượng | Cấu trúc | Điểm | Từ tham chiếu |
| --- | --- | --- | --- | --- |
| BCT(A) | Sơ–trung cấp, khoảng HSK3 | 70 câu: Nghe 30, Đọc 30, Viết 10 (viết chữ từ pinyin) | 300 | khoảng 600 từ thương mại |
| BCT(B) | Trung–cao cấp, khoảng HSK4–6 | 92 câu: Nghe 50, Đọc 40, Viết 2 bài | 300 | khoảng 4.000 |
| BCT Nói | Mọi trình độ | 15 câu, thi trên máy, câu hỏi thích ứng | xếp 1 trong 5 mức | không công bố |

Các số liệu trên lấy từ nguồn thứ cấp (xem mục 10). Trước khi làm đề thi thử, nhóm nội dung cần đối chiếu lại với trang thi chính thức, nhất là số chữ của HSK7–9 (có nguồn ghi 3.088) và mọi thay đổi của BCT từ 2024 trở đi.

### 2.2. Giả định nhịp học

- Học gần như mỗi ngày, 5–6 buổi mỗi tuần, khoảng 8–10 giờ mỗi tuần.
- Không có quãng nghỉ dài hơn 2 tuần; nếu có, app lùi mốc dự báo tương ứng.
- Người học tự học bằng app là chính, có thể kèm sách hoặc lớp ngoài.
- Học chậm nửa nhịp (4–5 giờ/tuần) thì mọi mốc kéo dài khoảng gấp rưỡi: thân chung thành khoảng 21 tháng, BCT xong khoảng năm thứ 4, HSK9 khoảng năm thứ 8.

### 2.3. Đơn vị thời gian trong app

App dùng ba đơn vị, không dùng phút:

| Đơn vị | Dùng để | Ví dụ hiển thị |
| --- | --- | --- |
| Tháng | Mốc lộ trình, kế hoạch từng chặng | "Tháng 9 / 14 của thân chung" |
| Năm + tháng | Tổng thời gian tu luyện | "Tu vi: 1 năm 7 tháng" |
| Bài / chặng / cảnh giới | Đơn vị hoàn thành | "Trúc Cơ trung kỳ · bài 12/24" |

Thời gian thực tế tính từ ngày bắt đầu và số tháng có học (tháng có ít nhất 8 buổi học tính là một tháng tu luyện). Dự báo kiểu "đến HSK5 vào khoảng tháng 3/2028" dựa trên tốc độ qua bài của 3 tháng gần nhất.

### 2.4. Năm kỹ năng và ngũ hành

| Kỹ năng | Ngũ hành | Tính năng app chính | Đo bằng |
| --- | --- | --- | --- |
| Nghe | Thủy | Nghe chép, hội thoại, đề nghe thi thử | Tỉ lệ đúng phần nghe, độ chính xác nghe chép |
| Nói | Hỏa | Nhại, nói với gia sư AI, luyện thanh điệu | Điểm phát âm, độ trôi chảy do AI chấm |
| Đọc | Mộc | Bài đọc trong bài học, thư viện đọc dài (cần làm) | Tỉ lệ đúng phần đọc, tốc độ đọc theo chữ |
| Viết | Kim | Tập viết chữ, viết câu, viết luận có AI chấm (cần làm) | Số chữ viết đúng, điểm bài viết |
| Dịch | Thổ | Luyện dịch Việt ↔ Trung (cần làm) | Điểm dịch do AI chấm |

Ngũ hành chỉ là lớp trình bày: số liệu bên dưới vẫn là điểm kỹ năng bình thường, và màn hình luôn ghi kèm tên kỹ năng tiếng Việt để người học không phải đoán.

### 2.5. Nguyên tắc thiết kế lộ trình

1. **Chuyển chặng bằng kết quả, không bằng lịch.** Hết tháng mà chưa qua thi thử thì ở lại ôn, app dời dự báo.
2. **Mọi từ đã học đều vào SRS.** Từ chặng trước không bị bỏ; SRS giữ chúng cho tới khi nhớ ổn định.
3. **Nghe và nói có mặt ở mọi tháng.** Không có tháng nào chỉ học từ vựng.
4. **Nội dung gắn với thế giới.** Từ vựng, hội thoại, bài đọc đều đặt trong bối cảnh của thế giới hiện tại.
5. **Thi thử đúng format thật.** Từ HSK3 trở đi, mỗi lần thi thử là đề đủ phần, đủ số câu.

<!-- pagebreak -->

## 3. Thân chung HSK1→HSK3 theo từng tháng

Ba thế giới đã có trong app: Trường học (Cấp 1, mã `c1`, 8 bài), Đại học (Cấp 2, mã `c2`, 10 bài), Văn phòng (Cấp 3, mã `c3`, 10 bài, đang ở nhánh riêng). Số bài hiện tại chưa đủ chứa toàn bộ từ vựng chuẩn HSK 3.0: 500 từ HSK1 chia cho 8 bài là hơn 60 từ mỗi bài. Báo cáo đề xuất mỗi bài giữ 25–30 từ cốt lõi, phần còn lại vào **gói từ mở rộng** ôn bằng SRS gắn với bài, và tăng dần số bài:

| Thế giới | Số bài hiện tại | Số bài đề xuất | Từ cốt lõi / bài | Từ trong gói mở rộng |
| --- | --- | --- | --- | --- |
| Trường học (HSK1) | 8 | 14–16 | 25–30 | khoảng 80 |
| Đại học (HSK2) | 10 | 20–24 | 25–30 | khoảng 150 |
| Văn phòng (HSK3) | 10 | 28–32 | 25–30 | khoảng 150 |

### 3.1. Thế giới Trường học: HSK1 (tháng 1–3)

Mục tiêu đầu ra: 500 từ, 300 chữ, 48 điểm ngữ pháp; tự giới thiệu, hỏi đáp đơn giản về bản thân, gia đình, số, thời gian, ăn uống; đọc câu ngắn có chữ đã học.

| Tháng | Trọng tâm | Từ tích luỹ cuối tháng | Ngữ pháp trọng tâm | Tính năng app chính | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- |
| 1 | Phát âm: 21 thanh mẫu, 36 vận mẫu, 4 thanh, biến điệu 不 và 一, thanh nhẹ; nét và bộ thủ thường gặp | 120 | Câu 是; câu hỏi 吗; đại từ nhân xưng; 不 phủ định | Bảng pinyin, luyện thanh điệu, tập viết 60 chữ đầu, bài 1–3 | Nghe phân biệt 4 thanh đúng trên 85% |
| 2 | Bản thân, gia đình, số đếm, ngày tháng, giờ giấc | 300 | 的 sở hữu; 几 / 多少; 有 / 没有; 在 chỉ nơi chốn; câu hỏi 呢 | Bài 4–9, SRS, nghe chép câu ngắn, nhại | Qua kiểm tra cuối bài của mọi bài đã học |
| 3 | Ăn uống, mua sắm cơ bản, lớp học, thầy cô, bạn bè; tổng ôn | 500 | 了 hoàn thành; 想 / 会 / 能; 太…了; 在 + động từ; lượng từ 个 本 杯 | Bài 10–16, gia sư AI chủ đề tự giới thiệu, thi thử HSK1 | Thi thử HSK1 đạt; tự giới thiệu 6–8 câu với gia sư AI |

Mục tiêu 5 kỹ năng khi rời Trường học:

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu câu 5–10 chữ nói chậm về chào hỏi, số, giá tiền, thời gian |
| Nói | Tự giới thiệu, hỏi tên, tuổi, quê, nghề; thanh điệu đúng ở từ một và hai âm tiết |
| Đọc | Đọc được câu và đoạn 3–4 câu dùng chữ đã học |
| Viết | Viết tay đúng 300 chữ; gõ pinyin ra chữ đúng |
| Dịch | Dịch từ và câu ngắn Việt ↔ Trung về chủ đề đã học |

Lỗi phổ biến của người Việt mà app nên bắt riêng ở chặng này: nhầm thanh 2 với thanh 3; đọc zh/ch/sh như tiếng Việt; bỏ âm cuối -n/-ng; sai trật tự định ngữ (nói "sách của tôi" thành 书我的).

### 3.2. Thế giới Đại học: HSK2 (tháng 4–7)

Mục tiêu đầu ra: tích luỹ 1.272 từ, 600 chữ, 129 điểm ngữ pháp; xoay xở được trong đời sống sinh viên: ký túc xá, thư viện, mua sắm, đi lại, hẹn bạn, kể kế hoạch cuối tuần.

| Tháng | Trọng tâm | Từ tích luỹ | Ngữ pháp trọng tâm | Tính năng app chính | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- |
| 4 | Ký túc xá, nhà ăn, thời gian biểu | 700 | 正在; 要…了; câu liên động; bổ ngữ thời lượng | Bài HSK2 đầu, SRS ôn HSK1, nghe chép hội thoại 4 lượt | Không còn thẻ HSK1 quá hạn trong SRS |
| 5 | Mua sắm, giá cả, so sánh, thời tiết | 900 | 比 so sánh; 跟…一样; 得 bổ ngữ trạng thái | Nhại hội thoại mua bán, gia sư AI nhập vai người bán | Hội thoại mua bán 6 lượt với gia sư AI |
| 6 | Đi lại, hỏi đường, phương tiện, kế hoạch | 1.100 | 过 kinh nghiệm; 着; 因为…所以; 虽然…但是 | Nghe chép chỉ đường, đọc tin nhắn, viết câu 15–20 chữ | Qua 2/3 số bài của thế giới |
| 7 | Sở thích, sức khoẻ, thi cử; tổng ôn | 1.272 | 就 / 才; bổ ngữ kết quả 完 好 到 懂; 一边…一边 | Thi thử HSK2, ôn SRS toàn bộ | Thi thử HSK2 đạt; SRS HSK1–2 nhớ ổn định trên 85% |

Mục tiêu 5 kỹ năng khi rời Đại học:

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu hội thoại 4–6 lượt về sinh hoạt hằng ngày, tốc độ chậm rõ |
| Nói | Kể việc trong ngày, mua bán, hẹn giờ, so sánh hai thứ; câu hai vế với 因为 / 虽然 |
| Đọc | Đọc đoạn 80–120 chữ, tin nhắn, thông báo ngắn trong trường |
| Viết | Viết tay 600 chữ; viết câu 15–25 chữ từ từ gợi ý |
| Dịch | Dịch câu hai vế Việt ↔ Trung |

### 3.3. Thế giới Văn phòng: HSK3 (tháng 8–14)

Mục tiêu đầu ra: tích luỹ 2.245 từ, 900 chữ, 210 điểm ngữ pháp; làm việc được trong văn phòng ở mức đơn giản: email ngắn, lịch họp, gọi điện, phỏng vấn, xin nghỉ. Đây là chặng dài nhất của thân chung vì lượng từ tăng 973 từ và bắt đầu có câu phức, bài đọc dài.

| Tháng | Trọng tâm | Từ tích luỹ | Ngữ pháp trọng tâm | Tính năng app chính | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- |
| 8 | Ngày đầu đi làm, giới thiệu đồng nghiệp, đồ văn phòng | 1.420 | Bổ ngữ xu hướng 上来 下去 进来; 越来越 | Bài Văn phòng đầu, gia sư AI nhập vai đồng nghiệp | Qua kiểm tra cuối bài |
| 9 | Lịch làm việc, hẹn họp, gọi điện | 1.560 | Câu chữ 把; 一…就; 先…然后 | Nghe chép cuộc gọi, nhại câu điện thoại | Gọi điện hẹn họp 8 lượt với gia sư AI |
| 10 | Email, tin nhắn công việc, nhờ và từ chối | 1.700 | 被 bị động; 只要…就; 如果…就 | Đọc email 150 chữ, viết email 3–5 câu | Email xin hẹn được AI chấm đạt |
| 11 | Phỏng vấn xin việc, kinh nghiệm, điểm mạnh | 1.850 | Bổ ngữ khả năng 得了 不了 看得懂; 除了…以外 | Gia sư AI phỏng vấn, nói 1 phút về bản thân | Phỏng vấn thử 10 câu hỏi |
| 12 | Công tác, khách sạn, đi xa, sức khoẻ | 2.000 | 连…都; 没有…那么 | Nghe thông báo sân bay, đọc lịch trình | Thi thử HSK3 phần nghe và đọc |
| 13 | Họp, báo cáo ngắn, nêu ý kiến | 2.150 | 是…的 nhấn mạnh; 又…又; 既…又 | Báo cáo 1–2 phút với gia sư AI, viết đoạn 5 câu | Báo cáo ngắn được AI chấm đạt |
| 14 | Tổng ôn, thi thử, cổng rẽ nhánh | 2.245 | Ôn toàn bộ 210 điểm ngữ pháp | Thi thử HSK3 đủ 4 phần, khảo sát mục tiêu | Thi thử HSK3 đạt; chọn nhánh BCT hoặc HSK4 |

Mục tiêu 5 kỹ năng khi rời Văn phòng:

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu hội thoại 6–10 lượt và thông báo công sở ở tốc độ bình thường |
| Nói | Trình bày việc mình làm, nhờ và từ chối lịch sự, hẹn họp, kể chuyện 8–10 câu |
| Đọc | Đọc đoạn 150–250 chữ, email, lịch trình, thông báo |
| Viết | Viết tay 900 chữ; viết đoạn 3–5 câu và email ngắn |
| Dịch | Dịch đoạn 3–4 câu về công việc Việt ↔ Trung |

### 3.4. Tỉ lệ thời gian theo kỹ năng ở thân chung

| Nhóm hoạt động | HSK1 | HSK2 | HSK3 |
| --- | --- | --- | --- |
| Từ vựng + ngữ pháp (bài học, SRS) | 40% | 35% | 30% |
| Nghe (nghe chép, hội thoại) | 25% | 25% | 25% |
| Nói (nhại, gia sư AI, thanh điệu) | 20% | 20% | 20% |
| Đọc | 5% | 10% | 15% |
| Viết và dịch | 10% | 10% | 10% |

### 3.5. Cổng rẽ nhánh (cuối tháng 14)

Cổng rẽ nhánh là một màn hình riêng, mở khi người học qua thi thử HSK3. Màn hình hỏi mục tiêu (đi làm với đối tác Trung Quốc; du học hoặc học lên cao; chưa rõ), cho xem hai lộ trình song song với mốc tháng/năm, rồi đề xuất một nhánh.

| Câu trả lời | Đề xuất | Lý do hiển thị cho người học |
| --- | --- | --- |
| Đi làm, buôn bán, xuất nhập khẩu | Nhánh A: BCT | Xong sau khoảng 1 năm 6 tháng nữa, chứng chỉ dùng được ngay trong công việc |
| Du học, học thạc sĩ, nghiên cứu, dạy tiếng | Nhánh B: HSK4–9 | Trường đại học Trung Quốc thường yêu cầu HSK; HSK4–6 cho đại học, HSK7–9 cho sau đại học |
| Chưa rõ | Nhánh B: HSK4 | HSK4 là nền chung cho cả hai hướng; chuyển sang BCT trong 3 tháng đầu không mất công |

Người học đổi nhánh được trong 3 tháng đầu sau khi rẽ, giữ nguyên cảnh giới. Sau 3 tháng vẫn đổi được nhưng app cảnh báo phần nội dung của nhánh mới chưa học.

Đây cũng là nơi giao diện chuyển từ ba thế giới đời thường sang thế giới Tu Tiên: màn hình cổng là "Sơn Môn", nơi người học chọn tông môn (xem mục 6).

<!-- pagebreak -->

## 4. Nhánh A: BCT theo từng tháng (tháng 15–32)

Tông môn: **Thương Minh** (liên minh thương nhân tu tiên). Bối cảnh nội dung: công ty xuất nhập khẩu Việt–Trung, nhà cung cấp, nhà máy, hội chợ thương mại, đàm phán, hợp đồng, logistics. Ba cảnh giới: Luyện Khí (BCT(A)), Trúc Cơ (BCT(B) phần 1), Kim Đan (BCT(B) phần 2 + BCT Nói).

Nhánh BCT vừa học thêm từ vựng thương mại vừa phải nâng nền tiếng Trung chung lên mức khoảng HSK5, vì BCT(B) tham chiếu khoảng 4.000 từ. Vì vậy mỗi tháng có hai luồng: **luồng thương mại** (từ, mẫu câu, tình huống kinh doanh) và **luồng nền** (từ HSK4–5 phổ thông xuất hiện nhiều trong đề BCT(B)).

### 4.1. Luyện Khí: BCT(A) (tháng 15–17)

Mục tiêu: qua BCT(A) (70 câu: Nghe 30, Đọc 30, Viết 10). Người học xử lý được tình huống công sở cơ bản bằng tiếng Trung: giới thiệu công ty, nhận cuộc gọi, đặt lịch, đọc bảng giá và email ngắn.

| Tháng | Kỳ | Chủ đề thương mại | Từ mới (thương mại + nền) | Kỹ năng trọng tâm | Tính năng app | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- | --- |
| 15 | Sơ kỳ → Trung kỳ | Giới thiệu công ty, chức danh, phòng ban, danh thiếp, tiếp khách | khoảng 120 + 80 | Nghe: tự giới thiệu, gọi điện ngắn. Nói: giới thiệu công ty 1 phút | Bài Thương Minh 1–6, gia sư AI nhập vai khách hàng, SRS gói từ thương mại | Giới thiệu công ty 8–10 câu được AI chấm đạt |
| 16 | Trung kỳ → Hậu kỳ | Đặt lịch hẹn, đi công tác, khách sạn, đặt vé | khoảng 120 + 80 | Nghe: cuộc gọi đặt lịch. Đọc: lịch trình, thông báo. Viết: chữ từ pinyin (dạng đề BCT(A)) | Nghe chép cuộc gọi, luyện viết chữ từ pinyin, đọc lịch trình | Thi thử BCT(A) phần Nghe |
| 17 | Hậu kỳ → Viên mãn | Báo giá đơn giản, đặt hàng, xác nhận đơn, email ngắn | khoảng 100 + 60 | Đọc: bảng giá, email xác nhận. Dịch: câu kinh doanh đơn giản | Thi thử BCT(A) đầy đủ, ôn tâm ma (lỗi lặp lại) | Độ Kiếp lên Trúc Cơ: thi thử BCT(A) từ 180/300 trở lên |

Ngưỡng 180/300 là ngưỡng nội bộ app đề xuất để người học đủ tự tin đăng ký thi thật, không phải ngưỡng chính thức của kỳ thi.

### 4.2. Trúc Cơ: BCT(B) phần 1 (tháng 18–24)

Mục tiêu: nắm phần Nghe và Đọc của BCT(B) (Nghe 50, Đọc 40). Người học theo được cuộc họp, buổi đàm phán; đọc được báo giá, hợp đồng mẫu, báo cáo bán hàng.

| Tháng | Kỳ | Chủ đề thương mại | Từ mới | Kỹ năng trọng tâm | Tính năng app | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- | --- |
| 18 | Sơ kỳ | Tìm nhà cung cấp, hội chợ Quảng Châu, catalogue | khoảng 110 | Nghe: giới thiệu sản phẩm. Nói: hỏi thông số, số lượng | Bài Thương Minh mới, gia sư AI nhập vai nhà cung cấp | Hỏi giá và thông số 10 lượt với gia sư AI |
| 19 | Sơ kỳ | Báo giá, điều kiện giao hàng (FOB, CIF), chiết khấu | khoảng 110 | Đọc: báo giá. Nghe: trao đổi giá | Bài đọc dài có tra từ (cần làm), nghe chép số liệu | Đọc báo giá 2 trang, trả lời 10 câu |
| 20 | Trung kỳ | Đàm phán giá, mặc cả, nhượng bộ | khoảng 100 | Nghe: đàm phán dài. Nói: đưa đề nghị, phản đề nghị | Gia sư AI đàm phán theo kịch bản, nhại câu lịch sự | Đàm phán thử 1 vòng với AI |
| 21 | Trung kỳ | Hợp đồng, điều khoản, thanh toán (L/C, T/T), đặt cọc | khoảng 100 | Đọc: hợp đồng mẫu. Dịch: điều khoản Việt ↔ Trung | Luyện dịch có AI nhận xét (cần làm) | Dịch 5 điều khoản hợp đồng |
| 22 | Hậu kỳ | Sản xuất, kiểm hàng, chất lượng, giao hàng, logistics | khoảng 100 | Nghe: báo cáo tiến độ. Đọc: biên bản kiểm hàng | Nghe chép, đọc dài, SRS | Thi thử BCT(B) phần Nghe |
| 23 | Hậu kỳ | Nhân sự, tuyển dụng, đào tạo, chế độ | khoảng 90 | Đọc: thông báo nội bộ, quy chế. Nói: phỏng vấn ứng viên | Gia sư AI nhập vai ứng viên | Thi thử BCT(B) phần Đọc |
| 24 | Viên mãn | Tổng ôn Nghe + Đọc, trừ tâm ma | khoảng 60 | Nghe và đọc ở tốc độ đề thật | Thi thử BCT(B) Nghe + Đọc | Độ Kiếp lên Kim Đan: Nghe + Đọc đạt ngưỡng nội bộ |

### 4.3. Kim Đan: BCT(B) phần 2 và BCT Nói (tháng 25–32)

Mục tiêu: hoàn thiện phần Viết của BCT(B) (2 bài viết) và đạt mức cao ở BCT Nói (15 câu thích ứng). Người học viết được email trang trọng, báo cáo, thư khiếu nại, đề xuất hợp tác; thuyết trình và xử lý tình huống khó bằng lời.

| Tháng | Kỳ | Chủ đề | Từ mới | Kỹ năng trọng tâm | Tính năng app | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- | --- |
| 25 | Sơ kỳ | Email trang trọng, thư mời, thư cảm ơn | khoảng 90 | Viết: email 150–200 chữ | Viết có AI chấm sửa (cần làm), mẫu thư | 3 email được AI chấm đạt |
| 26 | Sơ kỳ | Khiếu nại, xử lý sự cố, bồi thường | khoảng 90 | Nói: xin lỗi, giải thích. Viết: thư khiếu nại và thư trả lời | Gia sư AI nhập vai khách khó tính | Xử lý khiếu nại 10 lượt |
| 27 | Trung kỳ | Báo cáo bán hàng, số liệu, biểu đồ | khoảng 90 | Viết: mô tả biểu đồ, báo cáo 300 chữ. Nói: trình bày số liệu | Bài đọc biểu đồ, viết có AI chấm | Báo cáo 300 chữ đạt |
| 28 | Trung kỳ | Marketing, thương hiệu, thương mại điện tử | khoảng 90 | Đọc: bài báo kinh tế. Nói: đề xuất ý tưởng | Thư viện đọc dài, gia sư AI | Thuyết trình đề xuất 3 phút |
| 29 | Hậu kỳ | Đầu tư, tài chính doanh nghiệp, ngân hàng | khoảng 80 | Đọc: báo cáo tài chính đơn giản. Dịch: đoạn kinh tế | Luyện dịch, SRS | Dịch đoạn 150 chữ đạt |
| 30 | Hậu kỳ | Văn hóa kinh doanh Trung Quốc, tiệc tiếp khách, quan hệ | khoảng 70 | Nói: hội thoại xã giao trong tiệc, lời chúc | Gia sư AI nhập vai đối tác, nhại | Hội thoại xã giao 15 lượt |
| 31 | Viên mãn | Luyện đề BCT Nói 15 câu, phản xạ | khoảng 40 | Nói: trả lời tức thì, tự sửa lỗi | Thi thử BCT Nói thích ứng (cần làm) | Thi thử BCT Nói từ mức 4 trở lên |
| 32 | Viên mãn | Tổng ôn, thi thử đầy đủ BCT(B) | ôn | Cả 5 kỹ năng | Thi thử BCT(B) đầy đủ 92 câu | Độ Kiếp lên Nguyên Anh: thi thử BCT(B) đạt ngưỡng; sẵn sàng thi thật |

### 4.4. Tổng hợp nhánh BCT

| Cảnh giới | Tháng | Từ thương mại cộng dồn | Từ tổng (ước tính) | Bài thi đích |
| --- | --- | --- | --- | --- |
| Luyện Khí | 15–17 | khoảng 340 | khoảng 2.600 | BCT(A) |
| Trúc Cơ | 18–24 | khoảng 1.000 | khoảng 3.300 | BCT(B) Nghe + Đọc |
| Kim Đan | 25–32 | khoảng 1.550 | khoảng 4.000 | BCT(B) đầy đủ + BCT Nói |

Tỉ lệ thời gian theo kỹ năng ở nhánh BCT:

| Nhóm hoạt động | Luyện Khí | Trúc Cơ | Kim Đan |
| --- | --- | --- | --- |
| Từ vựng + ngữ pháp | 30% | 25% | 20% |
| Nghe | 25% | 30% | 20% |
| Nói | 20% | 15% | 25% |
| Đọc | 15% | 20% | 15% |
| Viết và dịch | 10% | 10% | 20% |

Sau khi xong BCT, người học có thể nhập Văn Uyên ở Trúc Cơ (HSK5) vì nền từ vựng khoảng 4.000 đã gần mức HSK5. App nên đề xuất bài kiểm tra nhảy cóc HSK5 thay vì bắt học lại HSK4.

<!-- pagebreak -->

## 5. Nhánh B: HSK4→HSK9 (tháng 15–66)

Tông môn: **Văn Uyên** (học viện của văn nhân tu tiên). Bối cảnh nội dung đi theo đời người học: sống ở thành phố Trung Quốc (HSK4), du học (HSK5–6), học sau đại học và nghiên cứu (HSK7–9). Sáu cảnh giới: Luyện Khí (HSK4), Trúc Cơ (HSK5), Kim Đan (HSK6), Nguyên Anh, Hóa Thần, Đại Thừa (ba chặng nội bộ của HSK7–9).

Từ HSK4, khối lượng mỗi tháng tăng lên rõ rệt so với thân chung: khoảng 200 từ mới mỗi tháng ở HSK4, 135 từ ở HSK5, 125 từ ở HSK6 và khoảng 190 từ ở HSK7–9 (5.636 từ trong 30 tháng). HSK4–6 chậm hơn về từ mới vì người học phải dành nhiều thời gian hơn cho đọc dài, viết luận và nghe bài giảng.

### 5.1. Luyện Khí: HSK4, thế giới Thành phố (tháng 15–19)

Mục tiêu đầu ra: tích luỹ 3.245 từ, 1.200 chữ, 286 điểm ngữ pháp. Người học sống được ở một thành phố Trung Quốc: thuê nhà, ngân hàng, bệnh viện, giao thông, công việc làm thêm, tin tức đời sống.

| Tháng | Kỳ | Chủ đề | Từ tích luỹ | Ngữ pháp trọng tâm | Tính năng app | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- | --- |
| 15 | Sơ kỳ | Đến thành phố mới, thuê nhà, hàng xóm, tiện ích | 2.450 | 不但…而且; 既然…就; 于是 | Bài Văn Uyên mới, gia sư AI nhập vai chủ nhà | Thuê nhà 10 lượt với gia sư AI |
| 16 | Trung kỳ | Ngân hàng, điện thoại, ứng dụng thanh toán, mua sắm online | 2.650 | 即使…也; 无论…都; 尽管…还是 | Đọc dài có tra từ (cần làm), nghe chép thông báo | Đọc bài 350 chữ, trả lời 8 câu |
| 17 | Trung kỳ | Bệnh viện, sức khoẻ, thể thao, ăn uống lành mạnh | 2.850 | 并且; 甚至; 否则; 难道…吗 | Gia sư AI nhập vai bác sĩ, viết đoạn 80 chữ | Đoạn 80 chữ được AI chấm đạt |
| 18 | Hậu kỳ | Việc làm thêm, đồng nghiệp, tin tức, xã hội | 3.050 | 由于; 以及; 不仅…也; 恐怕 | Nghe bản tin ngắn, nói ý kiến 1–2 phút | Thi thử HSK4 phần Nghe + Đọc |
| 19 | Viên mãn | Tổng ôn, trừ tâm ma, thi thử | 3.245 | Ôn 286 điểm ngữ pháp | Thi thử HSK4 đủ phần | Độ Kiếp lên Trúc Cơ: thi thử HSK4 đạt |

Mục tiêu 5 kỹ năng khi rời Luyện Khí (HSK4):

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu phỏng vấn, bản tin ngắn, hội thoại đời sống ở tốc độ tự nhiên |
| Nói | Trình bày ý kiến 1–2 phút về chủ đề quen, có lý do và ví dụ |
| Đọc | Đọc bài 300–400 chữ về đời sống, hiểu ý chính và chi tiết |
| Viết | Viết đoạn 80–100 chữ có mở, thân, kết |
| Dịch | Dịch đoạn ngắn đời sống hai chiều, giữ đúng nghĩa |

### 5.2. Trúc Cơ: HSK5, thế giới Du học (tháng 20–27)

Mục tiêu đầu ra: tích luỹ 4.316 từ, 1.500 chữ, 357 điểm ngữ pháp. Người học theo được lớp học dự bị đại học: làm thủ tục nhập học, nghe giảng ở tốc độ chậm, thảo luận nhóm, đọc báo, viết bài luận ngắn.

| Tháng | Kỳ | Chủ đề | Từ tích luỹ | Trọng tâm ngữ pháp và kỹ năng | Tính năng app | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- | --- |
| 20 | Sơ kỳ | Hồ sơ du học, visa, nhập học, ký túc quốc tế | 3.380 | Văn phong thủ tục; 凡是; 毕竟 | Đọc hướng dẫn nhập học, gia sư AI nhập vai cán bộ trường | Điền và giải thích hồ sơ với AI |
| 21 | Sơ kỳ | Lớp học, giảng viên, bài tập, thi cử | 3.510 | 与其…不如; 宁可…也 | Nghe bài giảng ngắn 5 phút (cần kho bài nghe dài) | Ghi ý chính bài giảng |
| 22 | Trung kỳ | Văn hóa, lễ tết, phong tục vùng miền | 3.650 | Thành ngữ 4 chữ thường gặp | Thư viện đọc dài, SRS thành ngữ | Đọc bài 500 chữ |
| 23 | Trung kỳ | Xã hội, môi trường, công nghệ | 3.790 | 随着; 对于; 在…看来 | Thảo luận nhóm với gia sư AI (nhiều vai) | Thảo luận 3 phút |
| 24 | Trung kỳ | Kinh tế đời sống, việc làm sinh viên | 3.920 | Câu dài nhiều mệnh đề | Viết luận 200 chữ có AI chấm | Luận 200 chữ đạt |
| 25 | Hậu kỳ | Nghệ thuật, văn học hiện đại, phim ảnh | 4.050 | 何况; 以免; 似乎 | Đọc truyện ngắn, nhại đoạn kể | Kể lại truyện 2 phút |
| 26 | Hậu kỳ | Tâm lý, giáo dục, gia đình | 4.190 | Viết luận theo đề HSK5 | Thi thử HSK5 Nghe + Đọc | Thi thử Nghe + Đọc đạt |
| 27 | Viên mãn | Tổng ôn, thi thử | 4.316 | Ôn 357 điểm ngữ pháp | Thi thử HSK5 đủ phần | Độ Kiếp lên Kim Đan: thi thử HSK5 đạt |

Mục tiêu 5 kỹ năng khi rời Trúc Cơ (HSK5):

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu bài giảng đơn giản, phim truyền hình có phụ đề tiếng Trung |
| Nói | Thảo luận nhóm, phát biểu có chuẩn bị 3 phút |
| Đọc | Đọc báo, tạp chí phổ thông 500–800 chữ |
| Viết | Bài luận 200–300 chữ có lập luận |
| Dịch | Dịch văn bản đời sống dài 200–300 chữ |

### 5.3. Kim Đan: HSK6, thế giới Du học nâng cao (tháng 28–36)

Mục tiêu đầu ra: tích luỹ 5.456 từ, 1.800 chữ, 424 điểm ngữ pháp. Người học học được chương trình đại học bằng tiếng Trung ở mức trung bình: nghe giảng chuyên ngành, đọc tài liệu dài, viết bài luận 400–600 chữ, tranh luận có dẫn chứng.

| Tháng | Kỳ | Chủ đề | Từ tích luỹ | Trọng tâm | Tính năng app | Mốc cuối tháng |
| --- | --- | --- | --- | --- | --- | --- |
| 28 | Sơ kỳ | Chọn chuyên ngành, đề cương môn học | 4.440 | Văn phong học thuật cơ bản | Đọc đề cương thật, SRS từ học thuật | Tóm tắt đề cương 150 chữ |
| 29 | Sơ kỳ | Khoa học phổ thông, y học, sinh học | 4.570 | Danh từ hoá, câu bị động trang trọng | Nghe bài giảng 15 phút | Ghi chú bài giảng có cấu trúc |
| 30 | Trung kỳ | Lịch sử Trung Quốc, triết học phổ thông | 4.700 | Thành ngữ, điển cố thường gặp | Thư viện đọc dài, chú giải điển cố | Đọc bài 1.000 chữ |
| 31 | Trung kỳ | Kinh tế, pháp luật phổ thông | 4.830 | Liên từ văn viết 鉴于, 从而, 进而 | Tranh luận với gia sư AI | Tranh luận 5 phút có dẫn chứng |
| 32 | Trung kỳ | Truyền thông, mạng xã hội, công nghệ | 4.960 | Viết luận nghị luận 400 chữ | Viết có AI chấm sửa | Luận 400 chữ đạt |
| 33 | Hậu kỳ | Văn học hiện đại, tản văn | 5.090 | Đọc hiểu hàm ý, tu từ | Đọc tản văn, nhại đọc diễn cảm | Phân tích đoạn văn 300 chữ |
| 34 | Hậu kỳ | Môi trường, đô thị hoá, dân số | 5.220 | Tóm tắt văn bản dài (dạng đề HSK6) | Luyện tóm tắt có AI chấm | Tóm tắt 1.000 chữ thành 400 chữ |
| 35 | Hậu kỳ | Tổng hợp chủ đề thi | 5.340 | Luyện đề từng phần | Thi thử HSK6 Nghe + Đọc | Thi thử Nghe + Đọc đạt |
| 36 | Viên mãn | Tổng ôn, thi thử | 5.456 | Ôn 424 điểm ngữ pháp | Thi thử HSK6 đủ phần | Độ Kiếp lên Nguyên Anh: thi thử HSK6 đạt |

Mục tiêu 5 kỹ năng khi rời Kim Đan (HSK6):

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu bài giảng chuyên ngành phổ thông, bản tin thời sự |
| Nói | Tranh luận có dẫn chứng, thuyết trình 5 phút |
| Đọc | Đọc bài báo dài, tài liệu học thuật phổ thông 1.000–1.500 chữ |
| Viết | Bài luận 400–600 chữ; tóm tắt văn bản dài |
| Dịch | Dịch chuyên ngành nhẹ (kinh tế, xã hội) 300–500 chữ |

### 5.4. HSK7–9: Nguyên Anh, Hóa Thần, Đại Thừa (tháng 37–66)

HSK7–9 thi chung một bài, nhưng 30 tháng là quá dài cho một chặng. App chia thành ba cảnh giới, mỗi cảnh giới khoảng 10 tháng, chia tiếp thành quý (3 tháng) để người học thấy tiến độ đều đặn. Tổng cộng thêm 5.636 từ, 1.200 chữ, 148 điểm ngữ pháp so với HSK6.

| Cảnh giới | Tháng | Từ tích luỹ cuối | Trọng tâm | Thế giới con |
| --- | --- | --- | --- | --- |
| Nguyên Anh | 37–46 | khoảng 7.300 | Nền tảng học thuật: đọc nghiên cứu, viết luận dài, nghe hội thảo | Thư viện đại học |
| Hóa Thần | 47–56 | khoảng 9.200 | Chuyên ngành: kinh tế, luật, khoa học, văn học; dịch chuyên ngành | Viện nghiên cứu |
| Đại Thừa | 57–66 | 11.092 | Tổng hợp: cổ văn trích dẫn, thuyết trình học thuật, dịch hai chiều chuyên sâu; thi thật | Diễn đàn học giả |

Lộ trình theo quý:

| Quý | Tháng | Cảnh giới · kỳ | Trọng tâm | Tính năng app | Mốc cuối quý |
| --- | --- | --- | --- | --- | --- |
| Q1 | 37–39 | Nguyên Anh sơ kỳ | Đọc bài nghiên cứu ngắn, thuật ngữ học thuật chung | Thư viện đọc dài cấp cao, SRS thuật ngữ | Tóm tắt bài nghiên cứu 2.000 chữ |
| Q2 | 40–42 | Nguyên Anh trung kỳ | Viết luận 800 chữ, lập luận nhiều tầng | Viết có AI chấm theo tiêu chí HSK7–9 | Luận 800 chữ đạt |
| Q3 | 43–46 | Nguyên Anh hậu kỳ → viên mãn | Nghe hội thảo, phát biểu học thuật 20 phút | Kho bài nghe dài, gia sư AI hỏi đáp sau thuyết trình | Thi thử HSK7–9 lần 1 (mục tiêu cấp 7) |
| Q4 | 47–49 | Hóa Thần sơ kỳ | Chuyên ngành 1 (người học chọn: kinh tế, luật, y, kỹ thuật, văn học) | Gói từ chuyên ngành, đọc tài liệu gốc | Đọc và tóm tắt tài liệu chuyên ngành |
| Q5 | 50–52 | Hóa Thần trung kỳ | Dịch chuyên ngành hai chiều | Luyện dịch có AI nhận xét, bộ thuật ngữ cá nhân | Dịch 800 chữ chuyên ngành đạt |
| Q6 | 53–56 | Hóa Thần hậu kỳ → viên mãn | Thuyết trình, phản biện, phiên dịch nối tiếp ngắn | Gia sư AI nhập vai hội đồng, luyện phiên dịch | Thi thử HSK7–9 lần 2 (mục tiêu cấp 8) |
| Q7 | 57–59 | Đại Thừa sơ kỳ | Cổ văn thường trích dẫn, thành ngữ điển cố nâng cao | Chú giải cổ văn, SRS điển cố | Đọc hiểu 20 đoạn cổ văn thường gặp |
| Q8 | 60–62 | Đại Thừa trung kỳ | Sản phẩm cuối: bài nghiên cứu ngắn hoặc báo cáo chuyên đề | Viết dài có AI chấm theo chương | Bài 3.000 chữ hoàn chỉnh |
| Q9 | 63–66 | Đại Thừa hậu kỳ → viên mãn | Luyện đề toàn phần, thi thật | Thi thử HSK7–9 đầy đủ | Độ Kiếp phi thăng: thi thử đạt mục tiêu cấp 9; đăng ký thi thật |

Mục tiêu 5 kỹ năng khi hoàn thành HSK7–9:

| Kỹ năng | Mục tiêu đầu ra |
| --- | --- |
| Nghe | Hiểu hội thảo, phát biểu học thuật, tranh luận truyền hình không phụ đề |
| Nói | Thuyết trình học thuật 20 phút, phản biện, phiên dịch nối tiếp đoạn ngắn |
| Đọc | Đọc tài liệu gốc chuyên ngành, văn học hiện đại, đoạn cổ văn thường trích dẫn |
| Viết | Bài nghiên cứu 3.000 chữ, văn bản trang trọng |
| Dịch | Biên dịch chuyên ngành hai chiều Việt ↔ Trung ở mức gần chuyên nghiệp |

### 5.5. Tỉ lệ thời gian theo kỹ năng ở nhánh HSK

| Nhóm hoạt động | Luyện Khí (HSK4) | Trúc Cơ (HSK5) | Kim Đan (HSK6) | Nguyên Anh | Hóa Thần | Đại Thừa |
| --- | --- | --- | --- | --- | --- | --- |
| Từ vựng + ngữ pháp | 28% | 25% | 22% | 22% | 20% | 18% |
| Nghe | 24% | 22% | 20% | 20% | 18% | 18% |
| Nói | 18% | 18% | 18% | 16% | 18% | 18% |
| Đọc | 18% | 20% | 22% | 24% | 22% | 22% |
| Viết và dịch | 12% | 15% | 18% | 18% | 22% | 24% |

<!-- pagebreak -->
