# Hướng dẫn Vận hành & Troubleshooting Kubernetes (`mini-his`)

## 1. Triển khai & Quan sát cơ bản

```powershell
# Triển khai toàn bộ manifest
kubectl apply -f k8s/

# Chờ rollout hoàn tất
kubectl rollout status deployment/postgres deployment/backend deployment/frontend -n mini-his

# Liệt kê tài nguyên
kubectl get pods,svc,pvc,deploy -n mini-his -o wide

# Xem chi tiết & events của 1 pod
kubectl describe pod <ten-pod> -n mini-his

# Đọc log backend
kubectl logs -f deployment/backend -n mini-his

# Truy cập vào bên trong container để kiểm tra
kubectl exec -it deployment/backend -n mini-his -- sh
```

## 2. Scaling (Lưu ý quan trọng!)

```powershell
# Scale backend & frontend lên 2 replicas (JWT stateless nên hoàn toàn an toàn)
kubectl scale deployment backend --replicas=2 -n mini-his
kubectl scale deployment frontend --replicas=2 -n mini-his
kubectl get pods -n mini-his

# Đưa về lại 1 replica cho nhẹ máy local
kubectl scale deployment backend --replicas=1 -n mini-his
kubectl scale deployment frontend --replicas=1 -n mini-his
```

> **CẢNH BÁO:** KHÔNG scale `deployment/postgres` lên `> 1` replica khi dùng PVC đơn (`ReadWriteOnce`) — pod mới sẽ bị kẹt hoặc lỗi khóa dữ liệu.

## 3. Rolling Update & Rollback

```powershell
# Cập nhật image / env mới
kubectl set image deployment/backend backend=mini-his-backend:v2 -n mini-his
kubectl rollout status deployment/backend -n mini-his

# Xem lịch sử revision
kubectl rollout history deployment/backend -n mini-his

# Quay lại phiên bản ổn định trước đó
kubectl rollout undo deployment/backend -n mini-his
```

## 4. Bài tập chẩn đoán 3 lỗi kinh điển (an toàn trên local)

### Lỗi 1: `ImagePullBackOff` / `ErrImagePull`
- **Tạo lỗi thử:**
  ```powershell
  kubectl set image deployment/frontend frontend=mini-his-frontend:khong-ton-tai -n mini-his
  kubectl get pods -n mini-his
  kubectl describe pod -l app=frontend -n mini-his
  ```
- **Dấu hiệu:** Events báo `Failed to pull image ... not found`.
- **Khắc phục:** `kubectl rollout undo deployment/frontend -n mini-his`

### Lỗi 2: `CrashLoopBackOff` (Backend không kết nối được PostgreSQL)
- **Tạo lỗi thử:**
  ```powershell
  kubectl set env deployment/backend DB_PASSWORD=sai-mat-khau -n mini-his
  kubectl logs -l app=backend -n mini-his --previous
  ```
- **Dấu hiệu:** Log báo `password authentication failed for user "minihis"`, pod restart liên tục.
- **Khắc phục:** `kubectl rollout undo deployment/backend -n mini-his`

### Lỗi 3: `Readiness Probe` thất bại (Pod `Running` nhưng `0/1 Ready`)
- **Tạo lỗi thử:**
  ```powershell
  kubectl patch deployment frontend -n mini-his --type=json `
    -p '[{"op":"replace","path":"/spec/template/spec/containers/0/readinessProbe/httpGet/path","value":"/sai-path"}]'
  kubectl describe pod -l app=frontend -n mini-his
  ```
- **Dấu hiệu:** Events báo `Readiness probe failed: HTTP probe failed with statuscode: 404`; Service không gửi traffic vào pod đó.
- **Khắc phục:** `kubectl rollout undo deployment/frontend -n mini-his`
