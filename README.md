# test_api

Ứng dụng TypeScript gồm API Express và chương trình đọc cột **Mark** từ bảng
Outdoor trên Wikipedia để tạo ảnh biểu đồ PNG.

## Cài đặt

Cần cài Node.js và Yarn. Tại thư mục dự án, chạy:

```sh
yarn install
yarn prepare
```

`yarn prepare` đăng ký Git hook Husky để chạy lint, kiểm tra format và test
trước khi commit.

### VS Code với Yarn Plug'n'Play

Sau khi cài dependencies hoặc thêm package, tạo lại SDK cho editor:

```sh
yarn dlx @yarnpkg/sdks vscode
```

Nếu VS Code vẫn báo không tìm thấy module, mở Command Palette và chạy
**TypeScript: Select TypeScript Version** → **Use Workspace Version**, sau đó
chạy **TypeScript: Restart TS Server**.

## Tạo biểu đồ từ Wikipedia

Chạy source TypeScript trực tiếp bằng `ts-node`:

```sh
yarn chart "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression"
```

Chương trình tải trang Wikipedia tiếng Anh, tìm bảng Outdoor trong mục
**Record progression**, chỉ lấy giá trị cột **Mark** (mét), rồi lưu ảnh
`mark-values.png` vào thư mục hiện tại. Các cột vận động viên, ngày và địa điểm
không được đưa vào biểu đồ.

Có thể chỉ định đường dẫn và tên file đầu ra bằng tham số thứ hai:

```sh
yarn chart "https://en.wikipedia.org/wiki/Women%27s_high_jump_world_record_progression" "output/high-jump.png"
```

Thư mục đầu ra sẽ được tạo nếu chưa tồn tại. Chương trình chỉ nhận URL dạng
`https://en.wikipedia.org/wiki/...`; nếu không tìm thấy bảng/cột phù hợp hoặc
không tải được trang, sẽ báo lỗi thay vì tạo ảnh rỗng.

## Chạy API Express

Khởi động server ở chế độ theo dõi thay đổi:

```sh
yarn dev
```

Mặc định API chạy ở cổng 3000. Có thể đặt biến môi trường `PORT` để đổi cổng.
Endpoint kiểm tra trạng thái:

```text
GET http://localhost:3000/health
```

Để chạy bản JavaScript đã build:

```sh
yarn build
yarn start
```

## Chạy JSON Server

Khởi động REST API giả lập sử dụng dữ liệu trong `db.json`:

```sh
yarn json-server
```

Server chạy ở cổng 3001.

## Kiểm tra chất lượng

```sh
yarn test                 # Chạy Jest
yarn test:coverage        # Chạy Jest và tạo báo cáo coverage
yarn lint                 # Chạy ESLint
yarn format               # Định dạng file bằng Prettier
yarn format:check         # Kiểm tra format
yarn build                # Kiểm tra TypeScript và build vào dist/
```

Scenario hành vi được ghi tại `features/mark-chart.feature`; test tương ứng
nằm trong `tests/markChart.test.ts`.
