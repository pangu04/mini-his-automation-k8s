# Mini HIS — QA Automation & DevOps Portfolio

Dự án **Mini HIS (Hospital Information System — Hệ thống quản lý phòng khám nhỏ)** 3 tầng chuẩn enterprise, được xây dựng nhằm thực hành và trình diễn trọn vẹn quy trình **Phát triển → Kiểm thử tự động 3 tầng → Container hóa → Triển khai Kubernetes → CI/CD với Jenkins**.

## Công nghệ sử dụng

- **System Under Test (3-tier):** Java 17 (Spring Boot 3, JWT, RBAC) + React (TypeScript, Vite, Nginx) + PostgreSQL 16
- **Kiểm thử (Test Pyramid):**
  - **Unit Tests:** JUnit 5, Mockito, MockMvc
  - **API & BDD Acceptance Tests:** Robot Framework (`RequestsLibrary`)
  - **E2E UI Tests:** Playwright (TypeScript, Page Object Model)
- **Hạ tầng & CI/CD:** Docker, Kubernetes (Docker Desktop K8s), Jenkins (Declarative Pipeline + Auto-Rollback)

## Nghiệp vụ chính

1. **Đăng nhập & Phân quyền (JWT + RBAC):** `RECEPTIONIST` (Lễ tân) và `DOCTOR` (Bác sĩ)
2. **Quản lý Bệnh nhân:** CRUD & tìm kiếm theo tên / số điện thoại / mã bệnh nhân
3. **Đặt lịch khám:** Tạo lịch, lọc trạng thái, chuyển trạng thái `PENDING → COMPLETED / CANCELLED`

## Tiến độ triển khai

- [x] Giai đoạn 1: Khởi tạo Git & khung dự án
- [x] Giai đoạn 2: Backend Spring Boot 3 + JWT + RBAC + Unit Tests
- [x] Giai đoạn 3: Frontend React + TypeScript + Nginx proxy
- [x] Giai đoạn 4: Kubernetes Manifests & Troubleshooting
- [x] Giai đoạn 5: Robot Framework API & RBAC Tests
- [x] Giai đoạn 6: Playwright E2E UI Tests (Page Object Model)
- [ ] Giai đoạn 7: Jenkins CI/CD Pipeline & Auto-Rollback
- [ ] Giai đoạn 8: Hoàn thiện tài liệu CV & Push GitHub
