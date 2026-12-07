# Thương Vụ Rau Củ — Bảng giá realtime

Web đi kèm board game **Thương Vụ Rau Củ**: một máy tính bảng giữa bàn làm bảng giá chung và là nơi Host bấm tăng giá mỗi vòng; người chơi mở trên điện thoại để xem giá, nhập số thẻ và xem điểm tạm tính, bảng xếp hạng cập nhật trực tiếp.

Công nghệ: Next.js + Tailwind CSS + Motion + Supabase (Postgres + Realtime).

## Cài đặt

1. **Tạo project Supabase** (gói miễn phí là đủ) tại supabase.com.
2. **Tạo bảng**: mở **SQL Editor** của project, dán toàn bộ nội dung file `supabase/migrations/0001_init.sql` rồi bấm **Run**.
3. **Biến môi trường**: sao chép `.env.example` thành `.env.local` và điền 3 giá trị lấy ở *Project Settings → API*:

   ```
   NEXT_PUBLIC_SUPABASE_URL=
   NEXT_PUBLIC_SUPABASE_ANON_KEY=
   SUPABASE_SERVICE_ROLE_KEY=
   ```

   `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng phía server — không chia sẻ, không commit file `.env.local`.
4. **Chạy thử**:

   ```bash
   npm install
   npm run dev
   ```

   Mở http://localhost:3000.

Kiểm tra: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.

## Triển khai lên Vercel

1. Đẩy code lên GitHub và **Import** repo trên Vercel (framework Next.js được nhận tự động).
2. Thêm 3 biến môi trường như trên (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) trong *Settings → Environment Variables*.
3. **Deploy**.

## Cách chơi

1. **Host** mở trang chủ trên máy tính bảng, bấm **Tạo bàn mới**. Máy hiện **mã PIN Host** (4 số) một lần — ghi lại để nhận quyền Host trên máy khác nếu cần (xem lại trong *Cài đặt* trên tablet).
2. Bảng giá hiện **mã QR** và mã bàn (vd. `RAU-4821`). **Người chơi** quét QR (hoặc vào trang chủ, nhập mã bàn), nhập tên.
3. Mỗi vòng, Host bấm +1 cho từng loại rau theo thẻ đã đánh rồi **Xác nhận vòng**; giá vượt 5 thì sập.
4. Người chơi nhập số thẻ của mình bằng nút −/+; điểm tạm tính và hạng cập nhật ngay. Hết vòng 6 là có kết quả cuối và bục top 3. Bấm **Mở bảng lớn** trên điện thoại để xem bảng giá đầy đủ.

> Lưu ý: PIN Host 4 số không giới hạn số lần thử — đủ cho chơi vui giữa bạn bè, không dùng cho việc cần bảo mật.
