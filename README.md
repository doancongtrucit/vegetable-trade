# Thương Vụ Rau Củ — Bảng giá realtime

Web đi kèm board game **Thương Vụ Rau Củ**: một máy tính bảng giữa bàn làm bảng giá chung và là nơi Host bấm tăng giá mỗi vòng; người chơi mở trên điện thoại để xem giá, nhập số thẻ và xem điểm tạm tính, bảng xếp hạng cập nhật trực tiếp.

Công nghệ: Next.js + Tailwind CSS + Motion + Supabase (Postgres + Realtime).

## Cài đặt

1. **Tạo project Supabase** (gói miễn phí là đủ) tại supabase.com.
2. **Tạo bảng**: mở **SQL Editor** của project, dán toàn bộ nội dung file `supabase/migrations/0001_init.sql` rồi bấm **Run**.
   Sau đó làm tương tự với `supabase/migrations/0002_price_history.sql` (lịch sử giá cho biểu đồ) và `0003_rounds_and_turns.sql` (số vòng, thứ tự đi trước). Chạy lần lượt theo số thứ tự; chạy lại nhiều lần cũng không sao.
   File SQL chỉ cần chạy **một lần** cho mỗi project (chạy lại cũng không hỏng gì).
3. **Biến môi trường**: sao chép `.env.example` thành `.env.local` và điền 3 giá trị lấy ở *Project Settings → API* (hoặc *API Keys*):

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ```

   `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng phía server — không chia sẻ, không commit file `.env.local`.

   Project Supabase mới có thể dùng tên khoá mới: **publishable key** (`sb_publishable_…`) tương ứng *anon key*, **secret key** (`sb_secret_…`) tương ứng *service_role key*. Loại nào cũng dùng được, điền vào đúng hai biến ở trên: publishable/anon → `NEXT_PUBLIC_SUPABASE_ANON_KEY`, secret/service_role → `SUPABASE_SERVICE_ROLE_KEY`.
4. **Chạy thử**:

   ```bash
   npm install
   npm run dev
   ```

   Mở http://localhost:3000.

Kiểm tra: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.

### Checklist chạy thử lần đầu

1. Chạy file SQL một lần trong SQL Editor (bước 2 ở trên), không báo lỗi.
2. Trên máy tính bảng: **Tạo bàn mới**, ghi lại PIN Host.
3. Hai điện thoại quét QR / nhập mã bàn và vào bàn với hai tên khác nhau — tên hiện trên bảng xếp hạng của tablet.
4. Bấm **Bắt đầu**, chơi một vòng có rau **sập** (giá vượt 5): tablet và điện thoại đều hiện hiệu ứng "SẬP!".
5. Bấm **Hoàn tác**: giá và số vòng quay lại như trước, không có hiệu ứng sập.
6. Xoá một người chơi trong danh sách người chơi của Host: người đó biến mất trên tablet và trên điện thoại còn lại; điện thoại bị xoá quay về màn hình nhập tên.
7. Trên một máy khác, mở bàn và **nhận quyền Host** bằng PIN: máy mới điều khiển được, máy cũ mất quyền Host.

### Tự dọn bàn cũ (tuỳ chọn)

Bàn không tự xoá. Nếu muốn, bật extension **pg_cron** (*Database → Extensions*) rồi chạy trong SQL Editor để mỗi giờ xoá các bàn không hoạt động quá 24 giờ (người chơi, lịch sử, khoá bí mật bị xoá theo nhờ `on delete cascade`):

```sql
select cron.schedule(
  'cleanup-old-rooms',
  '0 * * * *',
  $$delete from public.rooms where updated_at < now() - interval '24 hours'$$
);
```

Gỡ lịch: `select cron.unschedule('cleanup-old-rooms');`

## Triển khai lên Vercel

1. Đẩy code lên GitHub và **Import** repo trên Vercel (framework Next.js được nhận tự động).
2. Thêm 3 biến môi trường như trên (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; khoá publishable/secret mới cũng dùng được) trong *Settings → Environment Variables*.
3. **Deploy**.

## Cách chơi

1. **Host** mở trang chủ trên máy tính bảng, bấm **Tạo bàn mới**. Máy hiện **mã PIN Host** (4 số) một lần — ghi lại để nhận quyền Host trên máy khác nếu cần (xem lại trong *Cài đặt* trên tablet).
2. Bảng giá hiện **mã QR** và mã bàn (vd. `RAU-4821`). **Người chơi** quét QR (hoặc vào trang chủ, nhập mã bàn), nhập tên.
3. Mỗi vòng, Host bấm +1 cho từng loại rau theo thẻ đã đánh rồi **Xác nhận vòng**; giá vượt 5 thì sập.
4. Người chơi nhập số thẻ của mình bằng nút −/+; điểm tạm tính và hạng cập nhật ngay. Hết vòng 6 là có kết quả cuối và bục top 3. Bấm **Mở bảng lớn** trên điện thoại để xem bảng giá đầy đủ.

> Lưu ý: PIN Host 4 số không giới hạn số lần thử — đủ cho chơi vui giữa bạn bè, không dùng cho việc cần bảo mật.
