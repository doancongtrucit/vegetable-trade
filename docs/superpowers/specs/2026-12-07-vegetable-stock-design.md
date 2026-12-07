# Thương Vụ Rau Củ — Bảng giá realtime (Design)

Ngày: 2026-12-07 · Trạng thái: chờ duyệt

## 1. Mục đích & lý do

Board game **Thương Vụ Rau Củ** (Vegetable Stock, 2–6 người, ~15 phút) dùng 5 thẻ giá + 5 thẻ thị trường để theo dõi giá 5 loại rau, và cuối ván mọi người tự nhân số thẻ × giá để tính tiền. Việc dời giá bằng tay, xử lý "vượt trần thì sập giá" và cộng điểm cuối ván dễ sai và mất nhịp.

Web app này **thay phần thao tác thủ công đó**:
- Một **bảng giá điện tử** đặt giữa bàn (tablet/màn hình), một người chơi làm **Host** bấm cập nhật ngay trên máy đó.
- **Một trang web chung**: bất kỳ ai mở link phòng (tablet, điện thoại) đều thấy giá thay đổi trực tiếp.
- Người chơi dùng điện thoại **lưu tên, nhập số thẻ từng loại rau**, app tính điểm theo giá hiện tại; điểm hiện lên **bảng xếp hạng chung**.

Thành công = cả bàn chơi trọn một ván mà không cần đụng thẻ giá giấy, không ai phải tự cộng điểm, và màn hình đủ vui mắt để là một phần trải nghiệm.

## 2. Goals / Non-goals / Anti-goals

**Goals**
- Bảng giá 5 loại rau, mức giá **0–5**, cập nhật realtime trên mọi thiết bị trong phòng.
- Host thao tác nhanh trên tablet: bấm biểu tượng rau của thẻ còn sót, xác nhận vòng, hoàn tác.
- Đếm vòng 1→6, kết thúc ván.
- Người chơi: nhập tên + số thẻ, thấy điểm tạm tính theo giá hiện tại; bảng xếp hạng chung.
- Giao diện phong cách board game (bàn gỗ, thẻ giấy, token), có hiệu ứng tăng giá / sập giá (Framer Motion).
- Chịu được reload: tablet tải lại hay điện thoại vào muộn vẫn thấy đúng trạng thái.

**Non-goals (bản này)**
- **OCR / nhận diện ảnh thẻ** — để sau. Chỉ chừa chỗ gắn vào (xem §6.4).
- Thẻ thị trường đặc biệt & thẻ khuyến mãi — chưa biết luật, chưa đưa vào.
- Luật bỏ một loại rau khi chơi 2–3 người — không mô hình hoá; người chơi chỉ nhập 0 cho loại đó.
- Chia bài / mô phỏng toàn bộ game (rút thẻ, chọn thẻ). App chỉ là bảng giá + máy tính điểm; thẻ vẫn chơi bằng tay.
- Tài khoản người dùng, đăng nhập, lịch sử nhiều ván.

**Anti-goals (làm được nhưng coi như thất bại)**
- Host bấm nhầm mà không sửa được → ván hỏng.
- Một lần reload / mất mạng ngắn làm mất ván.
- Bảng giá trên tablet khó đọc từ khoảng cách ~1–1,5 m quanh bàn.
- Dùng hình ảnh/artwork chính thức của nhà phát hành: mọi hình rau là **hình tự vẽ/SVG/emoji gốc**, chỉ lấy cảm hứng phong cách board game.

## 3. Ràng buộc

- Stack (người dùng chọn): **Next.js (App Router) + Tailwind CSS + Framer Motion + Supabase (Postgres + Realtime)**. Deploy **Vercel**. Cả hai dùng gói miễn phí.
- Giao diện tiếng Việt. Code, tên file, commit tiếng Anh (Conventional Commits).
- Thiết bị: tablet ngang là màn chính của Host; điện thoại dọc cho người chơi. Trình duyệt di động hiện đại (Safari iOS, Chrome Android).
- Không lưu dữ liệu cá nhân ngoài tên hiển thị người chơi tự nhập.

## 4. Các hướng đã cân nhắc

| Hướng | Mô tả | Đánh đổi |
|---|---|---|
| **A. Next.js + Supabase DB + Realtime (ĐÃ CHỌN)** | Trạng thái phòng nằm trong Postgres; mọi client subscribe thay đổi | Bền khi reload, vào muộn vẫn đúng; bảng xếp hạng gọn. Cần tạo project Supabase + schema. |
| B. Next.js + Socket.io server riêng | Server Node giữ state trong RAM | Không chạy trên Vercel, cần VPS/Railway; restart là mất ván. Thêm vận hành, không thêm giá trị. |
| C. Supabase Realtime Broadcast, không DB | Tablet giữ state và phát đi | Nhanh dựng nhất, nhưng tablet reload/sập = mất ván; bảng xếp hạng phải đi vòng qua tablet. |

Người dùng chọn **A**, vì ván ngắn nhưng cả bàn phụ thuộc vào nó — reload không được làm mất ván, và A là cách duy nhất làm bảng xếp hạng gọn.

## 5. Luật giá (engine)

Đã thống nhất với người dùng:
- **5 loại rau**, mỗi loại có giá nguyên trong **[0, 5]**.
- **Khởi tạo ván**: 5 loại rau được gán ngẫu nhiên vào 5 mức **khác nhau trong 0–4** (theo setup gốc). Host có thể "xáo lại" hoặc chỉnh tay trước khi bắt đầu.
- **Mỗi vòng**: Host bấm các biểu tượng rau trên thẻ còn sót (có thể bấm cùng một loại nhiều lần). Mỗi lần bấm = +1 cho loại đó. Bấm "Xác nhận vòng" → áp dụng tất cả, vòng +1.
- **Vượt trần**: tăng từ 5 → **sập về `crashTo`** (mặc định **0**, cài đặt được 0 hoặc 1). Các lượt +1 áp dụng **tuần tự**: giá 4 nhận +2 → 5 → sập 0. *(Mặc định 0 là lựa chọn của người viết; nguồn hướng dẫn mơ hồ.)*
- **6 vòng**. Sau khi xác nhận vòng 6, ván chuyển sang trạng thái **kết thúc**: giá bị khoá, bảng xếp hạng chốt.
- **Hoàn tác**: Host hoàn tác được vòng vừa xác nhận (nhiều bước, quay lại tới đầu ván). Host cũng có **chỉnh tay** giá bất kỳ (ghi vào lịch sử như một sự kiện riêng).
- **Điểm** người chơi = Σ (số thẻ loại i × giá hiện tại loại i). Trước khi kết thúc là "tạm tính" theo giá hiện tại; sau khi kết thúc là điểm cuối.

Engine là **hàm thuần** (pure TypeScript, không phụ thuộc React/Supabase): `applyRound(prices, increments, config) → { prices, crashes[] }`, `score(counts, prices)`, `initialPrices(rng)`. Có unit test đầy đủ (vượt trần, nhiều lần +1, crashTo 0/1, hoàn tác).

Tên 5 loại rau, màu và biểu tượng nằm trong **một file cấu hình** (`vegetables.ts`) để đổi dễ dàng.

## 6. Thiết kế hệ thống

### 6.1 Phòng & vai trò
- **Tạo phòng** (trang chủ → "Tạo bàn mới"): sinh mã phòng ngắn dễ đọc (vd. `RAU-4821`) và một **host token** bí mật lưu `localStorage` trên tablet. Chỉ thiết bị có host token mới hiện nút điều khiển.
- **Tham gia**: mở link `/r/<code>` hoặc quét **QR** hiện trên bảng giá. Ai vào cũng thấy bảng giá + bảng xếp hạng.
- **Người chơi**: nhập tên → tạo bản ghi player + **player token** lưu `localStorage`, dùng để sửa số thẻ của chính mình. Reload vẫn nhận lại đúng người chơi.
- Không giới hạn người xem; người chơi có điểm: tối đa 6 (cảnh báo mềm nếu vượt, không chặn).
- Host cũng là người chơi: Host nhập điểm của mình trên điện thoại riêng (nút "Tôi cũng chơi" trên tablet đã bỏ), hoặc Host thêm tên mình trong "Người chơi".

### 6.2 Dữ liệu (Supabase Postgres)
- `rooms`: `id`, `code` (unique), `host_token_hash`, `status` (`setup` | `playing` | `finished`), `round` (0–6), `prices` (jsonb, 5 số), `crash_to`, `created_at`, `updated_at`.
- `room_events`: lịch sử thay đổi giá để hoàn tác — `id`, `room_id`, `seq`, `kind` (`setup` | `round` | `manual`), `before` (jsonb), `after` (jsonb), `increments` (jsonb), `crashes` (jsonb), `undone` (bool), `created_at`.
- `players`: `id`, `room_id`, `name`, `token_hash`, `counts` (jsonb, 5 số), `updated_at`.
- Điểm **không lưu**, luôn tính từ `counts × prices` ở client (một nguồn sự thật).

### 6.3 Đọc / ghi / realtime
- **Đọc**: client dùng anon key; RLS cho phép `select` công khai theo `room` (không lộ cột token hash — dùng view hoặc chỉ chọn cột an toàn).
- **Ghi**: không ghi trực tiếp từ client. Mọi thay đổi đi qua **Next.js Route Handlers / Server Actions** dùng service role key, kiểm tra host token / player token, chạy engine, ghi `rooms` + `room_events` trong một transaction (hoặc RPC Postgres).
- **Realtime**: client subscribe `postgres_changes` trên `rooms` (theo id) và `players` (theo room_id). Khi nhận thay đổi giá, client so sánh với giá cũ để chạy hiệu ứng tăng / sập. Sự kiện `room_events` mới nhất cung cấp `crashes` để hiệu ứng sập đúng loại rau.
- Mất kết nối: hiển thị chấm trạng thái "đang kết nối lại"; khi kết nối lại thì refetch toàn bộ trạng thái phòng.

### 6.4 Chỗ chừa cho OCR sau này
Màn nhập số thẻ dùng component `CountsEditor` nhận `counts` và callback `onChange`. Sau này thêm nút "Chụp thẻ" sinh ra `counts` gợi ý rồi đổ vào cùng editor để người chơi sửa và xác nhận. Không cần thay schema.

## 7. Giao diện

Phong cách: **mặt bàn gỗ**, thẻ giấy kem bo góc có viền in, token gỗ/tròn, font dày dễ đọc (vd. một font display tròn cho số + font sans cho chữ, có dấu tiếng Việt). Màu theo từng loại rau. Tất cả artwork tự làm.

**Bảng giá (tablet, ngang)** — màn chính:
- Thang giá 0–5 dạng cột/track như thẻ giá thật; mỗi loại rau là một token nằm ở mức hiện tại.
- Số giá **rất to**, đọc được từ ~1,5 m. Chỉ báo "Vòng 3/6".
- Khu bảng xếp hạng thu gọn ở cạnh (tên + điểm tạm tính, sắp xếp giảm dần).
- QR + mã phòng hiển thị góc (thu nhỏ được).
- Hiệu ứng: token trượt lên khi tăng; khi sập: token rung, rơi về đáy, chữ "SẬP GIÁ!"; con số đếm nhảy.

**Điều khiển Host (cùng màn tablet)**:
- Hàng 5 nút biểu tượng rau lớn để bấm +1 (hiện số lần đã bấm trên mỗi nút, có nút trừ để bỏ bớt trước khi xác nhận).
- Xem trước kết quả (giá mới, cảnh báo sắp sập) trước khi bấm **"Xác nhận vòng"**.
- Nút **Hoàn tác**, **Chỉnh tay**, **Cài đặt** (crashTo), **Kết thúc ván / Ván mới**.
- Màn setup: giá khởi đầu ngẫu nhiên, nút "Xáo lại", chỉnh tay, "Bắt đầu".

**Điện thoại người chơi (dọc)**:
- Bảng giá dạng gọn (5 hàng: rau – giá – mũi tên thay đổi).
- Ô nhập tên (lần đầu), sau đó `CountsEditor`: mỗi loại rau một stepper −/+ lớn.
- Điểm tạm tính to, cập nhật ngay khi giá hoặc số thẻ đổi; vị trí trên bảng xếp hạng.
- Khi ván kết thúc: màn kết quả, podium top 3.

## 8. Phần người dùng đã quyết
- Một tablet giữa bàn là bảng giá và là nơi Host bấm.
- Một web chung, ai truy cập cũng thấy giá đổi realtime.
- Người chơi lưu tên, điểm hiện trên màn hình chung.
- Mức giá 0–5. Không OCR ở bản này — nhập tay.
- Stack: Next.js + Tailwind + Framer Motion + Supabase (hướng A).
- **Vượt 5 thì sập về 0** (`crashTo` mặc định 0; vẫn để cài đặt được).
- **Thông tin công khai**: số thẻ và điểm tạm tính của mọi người chơi hiển thị trực tiếp cho tất cả trong suốt ván, để người chơi suy luận và tính nước đi. Bảng xếp hạng nên cho xem cả số thẻ từng loại của mỗi người (mở rộng khi chạm vào tên).

## 9. Lựa chọn của người viết (người dùng chưa xác nhận)
- Áp dụng +1 tuần tự trong một vòng; hoàn tác nhiều bước.
- Mã phòng + host token trong localStorage thay cho đăng nhập.
- Điểm tính ở client, không lưu.
- Tối đa 6 người chơi là cảnh báo mềm.

- **Host quản lý người chơi**: host token được thêm / sửa tên / sửa số thẻ / xoá bất kỳ người chơi nào (cho người không có điện thoại, đổi máy, tạo trùng). Tablet có màn "Người chơi".
- **Khôi phục Host**: khi tạo phòng sinh **PIN host 4 số**, hiện trong Cài đặt trên tablet. Thiết bị khác nhập mã phòng + PIN để nhận quyền Host (cấp host token mới).
- **Ván mới**: dùng lại cùng phòng và danh sách người chơi; reset vòng, giá khởi đầu mới, số thẻ về 0, xoá `room_events`. Không cần bảng `games`.
- **Engine chi tiết**: +1 áp dụng tuần tự (4 nhận +3 → 5 → 0 → 1); một loại có thể sập nhiều lần trong một vòng. Hoàn tác là một ngăn xếp gồm cả vòng lẫn chỉnh tay; hoàn tác được vòng 6 để quay lại trạng thái đang chơi.
- **Token không lộ qua realtime**: hash token để ở bảng riêng (`room_secrets`, `player_secrets`), không có quyền select công khai.

## 10. Để builder tự quyết
- Cấu trúc thư mục, cách chia component, thư viện QR, font cụ thể.
- Chi tiết RLS / RPC, cách băm token.
- Dọn phòng cũ (vd. xoá phòng > 24h bằng cron Supabase) — nên có, cách làm tuỳ.
- Mức độ e2e test; unit test cho engine là bắt buộc.
- Hướng dẫn deploy (README): tạo project Supabase, chạy migration, biến môi trường, deploy Vercel.
