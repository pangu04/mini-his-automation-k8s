# Hướng dẫn Khởi chạy Jenkins CI/CD (Docker Desktop Windows)

## 1. Chuẩn bị `kubeconfig` cho Jenkins container

```powershell
# Chạy sau khi đã bật Kubernetes trong Docker Desktop Settings
.\jenkins\prepare-kubeconfig.ps1
```

## 2. Khởi chạy Jenkins

```powershell
docker compose -f jenkins/docker-compose.yml up -d --build
```

Mở trình duyệt tại: `http://localhost:8090`

Lấy mật khẩu admin lần đầu:

```powershell
docker exec mini-his-jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

## 3. Tạo Jenkins Pipeline Job

1. Chọn **New Item** → đặt tên `mini-his-pipeline` → chọn **Pipeline** → **OK**.
2. Mục **Pipeline**:
   - **Definition:** `Pipeline script from SCM`
   - **SCM:** `Git`
   - **Repository URL:** URL GitHub repo của bạn
   - **Branch Specifier:** `*/main`
   - **Script Path:** `Jenkinsfile`
3. *(Tùy chọn)* Thêm **Jenkins Credentials** tại **Manage Jenkins → Credentials** (vd: GitHub PAT nếu repo private, dùng qua `withCredentials` thay vì hardcode trong `Jenkinsfile`).
4. Nhấn **Save** → **Build Now** (hoặc **Build with Parameters**).

## 4. Tự động kích hoạt khi push code

- **Mặc định (100% local):** `Jenkinsfile` đã bật `pollSCM('H/5 * * * *')` — cứ mỗi 5 phút Jenkins tự kiểm tra commit mới trên GitHub và chạy pipeline, **không cần ngrok**.
- **Tùy chọn nâng cao (GitHub Webhook qua Smee.io):**
  1. Tạo channel miễn phí tại https://smee.io và copy Webhook Proxy URL.
  2. Gắn URL đó vào **GitHub Repo → Settings → Webhooks** (Content type: `application/json`, Event: `Just the push event`).
  3. Chạy `npx smee-client -u <SMEE_URL> -t http://localhost:8090/github-webhook/` trên máy local.
  4. Trong Jenkins job, tích chọn **GitHub hook trigger for GITScm polling**.

## 5. Kiểm chứng tình huống lỗi & Auto-Rollback

1. Sửa tạm 1 assertion trong `tests/robot/tests/01_auth_api.robot` cho sai (vd: đổi `UP` thành `DOWN`) rồi push lên GitHub.
2. Jenkins tự chạy pipeline → Deploy bản mới → Robot fail → Pipeline báo **FAILURE**.
3. Kiểm tra:
   - **Robot Framework API Report** và **Playwright E2E UI Report** vẫn xem được ở menu bên trái.
   - Console log hiển thị bước **`kubectl rollout undo`** tự động quay về phiên bản ổn định trước đó.
