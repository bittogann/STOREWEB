# MIDFINGER — Streetwear E-commerce

React (Vite) + Zustand + React Router · Node/Express · MongoDB (Mongoose).

```
midfinger/
├─ backend/    API + Admin API + WebSocket thông báo đơn mới
└─ frontend/   Website khách hàng + trang /admin
```

## 1. Chạy trên máy (local)

Cần: Node.js ≥ 18 và một MongoDB (Atlas miễn phí hoặc MongoDB local).

```bash
# Backend
cd backend
cp .env.example .env        # rồi điền MONGODB_URI, JWT_SECRET, ADMIN_USERNAME, ADMIN_PASSWORD
npm install
npm run dev                 # http://localhost:4000

# Frontend (cửa sổ terminal khác)
cd frontend
cp .env.example .env
npm install
npm run dev                 # http://localhost:5173
```

Lần chạy đầu tiên, nếu database trống, backend tự nạp dữ liệu mẫu (14 sản phẩm, danh mục, voucher
`MIDFINGER10`, `FREESHIP`, `NEWKID20`, 2 cửa hàng, nội dung trang chủ). Tắt bằng `AUTO_SEED=false`.
Nạp lại thủ công: `npm run seed` (hoặc `npm run seed -- --reset` để xoá và nạp lại).

## 2. Trang quản trị

Vào `/admin`, đăng nhập bằng **`ADMIN_USERNAME`** và **`ADMIN_PASSWORD`** trong `backend/.env` (không nằm trong mã nguồn nên không lộ khi xem source). Trang không có link nào trỏ tới `/admin`, bạn tự gõ đường dẫn. Hoặc đăng nhập tài khoản có `role: "admin"`
(sửa `role` trong collection `users` trên MongoDB Atlas).

Admin quản lý được: sản phẩm (ảnh, size, màu, tồn kho), danh mục, nội dung trang chủ (ticker, hero ảnh/video,
marquee, banner, giới thiệu, countdown), cửa hàng, voucher, đơn hàng (đổi trạng thái, huỷ → hoàn kho),
thư viện media, cài đặt chung. Có chuông thông báo đơn mới (WebSocket).
Sau khi deploy, mọi chỉnh sửa đều làm trên trang `/admin`, không cần sửa code.

## 3. Deploy miễn phí

### MongoDB Atlas
1. Tạo cluster **M0 (Free)** → Database Access: tạo user + mật khẩu.
2. Network Access: thêm `0.0.0.0/0` (Render dùng IP động).
3. Connect → Drivers → copy chuỗi kết nối, thêm tên DB: `...mongodb.net/midfinger?retryWrites=true&w=majority`.

### Backend → Render
- New → Web Service → chọn repo. **Root Directory:** `backend` · **Build:** `npm install` · **Start:** `node server.js` · Instance: Free.
- Environment:
  | Biến | Giá trị |
  |---|---|
  | `MONGODB_URI` | chuỗi Atlas ở trên |
  | `JWT_SECRET` | chuỗi ngẫu nhiên dài ≥ 32 ký tự |
  | `ADMIN_USERNAME` | tên đăng nhập admin |
  | `ADMIN_PASSWORD` | mật khẩu admin (đặt dài, khó đoán) |
  | `NODE_ENV` | `production` |
  | `FRONTEND_URL` | domain frontend (VD `https://midfinger.vercel.app`), nhiều domain cách nhau dấu phẩy |

### Frontend → Vercel
- Import repo. **Root Directory:** `frontend` · Framework: Vite.
- Environment:
  - `VITE_API_URL` = `https://<ten-backend>.onrender.com/api`
  - `VITE_WS_URL` = `wss://<ten-backend>.onrender.com`
- `vercel.json` đã có sẵn rewrite để các đường dẫn như `/shop`, `/admin` không bị 404 khi tải lại trang.
- Sau khi có domain Vercel, quay lại Render cập nhật `FRONTEND_URL` rồi redeploy.

### Tên miền riêng (VD midfinger.vn)
Vercel → Settings → Domains → thêm domain, trỏ DNS theo hướng dẫn. Thêm domain đó vào `FRONTEND_URL` ở Render.

## App quản trị trên điện thoại (cài như một ứng dụng)

Mở `https://<tên-miền-web>/app` trên điện thoại, đăng nhập bằng đúng tài khoản admin (`ADMIN_USERNAME` / `ADMIN_PASSWORD`).
- **Đơn hàng:** lọc theo trạng thái, tìm theo mã/tên/số điện thoại, bấm vào đơn để gọi khách, chép địa chỉ giao, xác nhận → giao → hoàn tất hoặc huỷ.
  Đơn mới tới được báo bằng chuông, rung và dòng thông báo (làm mới tự động mỗi 30 giây và qua WebSocket).
- **Thêm SP:** chụp hoặc chọn ảnh từ điện thoại, nhập tên, giá, danh mục, size, màu, tồn kho, rồi đăng. Sản phẩm hiện ngay trên web.
- **Sản phẩm:** sửa giá, tồn kho, size hết hàng, thêm/xoá ảnh, xoá sản phẩm.
- **Cài lên màn hình chính:** Android (Chrome): menu ⋮ → "Cài đặt ứng dụng"; iPhone (Safari): Chia sẻ → "Thêm vào MH chính". Tab **Khác** có hướng dẫn và nút cài.
- Dùng chung backend, database và ảnh (Cloudinary) với trang `/admin`, nên mọi thay đổi hiện ở cả hai nơi và trên website.
- Bản demo: thêm `#app` vào cuối link để xem.
- Chưa có thông báo đẩy khi app đóng hẳn (cần thêm Web Push); hiện thông báo hoạt động khi app đang mở hoặc chạy nền.

## Email cho khách (xác nhận đơn và cập nhật trạng thái)

Khách đặt hàng sẽ nhận email xác nhận. Mỗi khi admin đổi trạng thái đơn (Đã xác nhận, Đang giao, Đã giao, Đã huỷ) khách nhận thêm một email. Email bằng tiếng Việt hoặc tiếng Anh theo ngôn ngữ khách đang dùng khi đặt hàng.

Render gói miễn phí chặn cổng SMTP nên backend gửi qua API của dịch vụ email. Dùng **Mailjet** (miễn phí 200 email/ngày, không cần tên miền):
1. Đăng ký tại mailjet.com. Vào Account Settings → Senders & Domains → Add a sender address, thêm email của bạn và bấm link xác minh trong hộp thư.
2. Vào Account Settings → REST API → API Key Management (hoặc SMTP and SEND API settings) để lấy **API Key** và **Secret Key**.
3. Trên Render → Environment thêm: `MAILJET_API_KEY`, `MAILJET_SECRET_KEY`, `MAIL_FROM` (đúng email đã xác minh ở bước 1), `MAIL_FROM_NAME` (tên hiện cho khách, VD MIDFINGER), tuỳ chọn `MAIL_REPLY_TO`.
4. Mở `/health` trên backend, thấy `"mail":"mailjet"` là đã bật.

Cũng dùng được **Brevo** (`BREVO_API_KEY` + `MAIL_FROM`, miễn phí 300 email/ngày, không cần tên miền) hoặc **Resend** (`RESEND_API_KEY` + `MAIL_FROM`, cần tên miền riêng đã xác minh). Chỉ nên điền một dịch vụ. Không điền gì thì web vẫn chạy bình thường, chỉ là không gửi email. Email lỗi không bao giờ làm hỏng việc đặt hàng hay đổi trạng thái.

## 4. Lưu ý quan trọng khi dùng gói miễn phí

- **Ảnh/video upload từ Admin**: nếu KHÔNG cấu hình Cloudinary thì lưu trên ổ đĩa của Render, mà gói Free không giữ ổ đĩa nên ảnh mất khi service khởi động lại.
  Để giữ lâu dài, tạo tài khoản Cloudinary (miễn phí) rồi thêm biến `CLOUDINARY_URL` (xem `backend/.env.example`) vào Environment của Render.
  Có biến này, ảnh upload tự lên Cloudinary và thư viện Media đọc từ Cloudinary. Dữ liệu text (sản phẩm, đơn hàng…) nằm trên Atlas nên không mất.
- Render Free "ngủ" sau ~15 phút không có truy cập; request đầu tiên sau đó mất ~30–60 giây. Dùng UptimeRobot ping `/health` mỗi 10 phút nếu muốn tránh.
- **Không commit file `.env`** (đã có trong `.gitignore`). Nếu từng đẩy `.env` lên GitHub, hãy đổi mật khẩu MongoDB, `JWT_SECRET`, `ADMIN_PASSWORD`.
- Mã QR thanh toán: tự tạo theo đúng số tiền đơn hàng (một mã VietQR duy nhất, quét được bằng app ngân hàng và ví điện tử), không cần ảnh QR. Đổi ngân hàng / số tài khoản trong Admin → Cài đặt → Thanh toán (mặc định nằm ở `frontend/src/data/payment.js`).

## 5. API chính

| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/products` · `/api/products/:id` | Danh sách / chi tiết (id số hoặc slug) |
| POST | `/api/orders` | Đặt hàng (trừ kho nguyên tử, tính lại giá/ship/voucher ở server) |
| GET | `/api/orders/:mã?email=` | Tra cứu đơn (cần đúng email) |
| GET | `/api/orders` | Đơn của tôi (cần đăng nhập) |
| POST | `/api/discount/validate` | Kiểm tra voucher |
| POST | `/api/auth/register` · `/login` · GET/PUT `/me` | Tài khoản, sổ địa chỉ, hạng thành viên |
| GET | `/api/homepage` · `/settings` · `/stores` · `/categories` | Nội dung do Admin quản lý |
| * | `/api/admin/*` | Admin (`Authorization: Bearer <token>` lấy từ `POST /api/admin/login`, hoặc JWT tài khoản có `role: admin`) |

## Sửa nội dung website trong Admin (không cần động vào mã nguồn)
- **Văn bản & dịch**: sửa mọi đoạn chữ (menu, nút, trang chính sách, giới thiệu, chân trang...) cả tiếng Việt lẫn English. Nội dung đã nhập (mô tả sản phẩm, cửa hàng, trang chủ...) cũng hiện ở đây để thêm bản dịch tiếng Anh. Lưu vào `settings.texts`.
- **Cài đặt**: tên và ảnh logo, thương hiệu, freeship, thanh toán QR, mạng xã hội, SEO.
- **Sản phẩm, Danh mục, Mã giảm giá, Cửa hàng, Trang chủ (nút + ảnh/video nền), Media**: các tab riêng.
