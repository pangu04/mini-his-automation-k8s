# Mini HIS — QA Automation & DevOps Portfolio

Dự án **Mini HIS (Hospital Information System — Hệ thống quản lý phòng khám nhỏ)** 3 tầng chuẩn enterprise, xây dựng trọn vẹn luồng **Phát triển → Kiểm thử tự động 3 tầng (Unit / API / E2E) → Container hóa → Triển khai Kubernetes → CI/CD Jenkins kèm Auto-Rollback**.

## Kiến trúc tổng quan

```mermaid
flowchart LR
    DEV["Git / GitHub"] --> JENKINS["Jenkins (Docker)\nDeclarative Pipeline"]
    JENKINS -->|"1. Build + Unit Tests"| IMG["Docker Images\n(mini-his-backend,\nmini-his-frontend)"]
    JENKINS -->|"2. kubectl apply"| K8S["Kubernetes Cluster (namespace: mini-his)"]

    subgraph K8S["Kubernetes Cluster (Docker Desktop)"]
        FE["Frontend Pod\nReact + Nginx\n(NodePort :30080)"]
        BE["Backend Pod\nSpring Boot 3 + JWT\n(ClusterIP :8080)"]
        DB["Database Pod\nPostgreSQL 16 + PVC\n(ClusterIP :5432)"]
        CM["ConfigMap + Secret"]
        FE -->|"/api proxy"| BE
        BE -->|"JPA / JDBC"| DB
        CM -.-> BE
        CM -.-> DB
    end

    JENKINS -->|"3. API & RBAC Tests"| RF["Robot Framework\n(RequestsLibrary)"]
    JENKINS -->|"4. E2E UI Tests"| PW["Playwright\n(TypeScript + POM)"]
    RF -->|"HTTP /api"| FE
    PW -->|"Browser UI"| FE
    RF -.->|"Fail -> Auto Rollback"| K8S
    PW -.->|"Fail -> Auto Rollback"| K8S
```

## Công nghệ sử dụng

| Tầng | Công nghệ | Vai trò |
|---|---|---|
| **Backend** | Java 17, Spring Boot 3.3, Spring Security (JWT), JPA, PostgreSQL 16 | REST API, RBAC (`RECEPTIONIST`/`DOCTOR`), Validation, DataSeeder |
| **Frontend** | React 18, TypeScript, Vite, Nginx | Giao diện y tế 3 màn hình + reverse proxy `/api` |
| **Unit Tests** | JUnit 5, Mockito, MockMvc | 12 test kiểm tra logic nghiệp vụ, validation, 401/403 |
| **API & BDD Tests** | Robot Framework (`RequestsLibrary`) | Kiểm thử keyword-driven CRUD, RBAC, state transition, teardown |
| **E2E UI Tests** | Playwright (TypeScript, Page Object Model) | Kiểm thử giao diện liên vai trò, HTML/JUnit report, trace/screenshot |
| **Orchestration** | Docker (multi-stage), Kubernetes (Docker Desktop) | Namespace, ConfigMap, Secret, PVC, Probes, Rolling Update/Rollback |
| **CI/CD** | Jenkins (Docker + Declarative `Jenkinsfile`) | Build, Test, Deploy K8s, Publish Reports, Poll SCM, Auto-Rollback |

## Screenshots (Kết quả chạy thực tế)

### 1. Giao diện Mini HIS (Đăng nhập & Phân quyền RBAC)
| Màn hình đăng nhập | Giao diện Lễ tân (`RECEPTIONIST`) | Giao diện Bác sĩ (`DOCTOR`) |
|---|---|---|
| ![Login](docs/screenshots/login.png) | ![Receptionist UI](docs/screenshots/ui-app-receptionist.png) | ![Doctor UI](docs/screenshots/ui-app-doctor.png) |

### 2. Kubernetes Cluster (`mini-his` — 3/3 Pod `1/1 Running`, `0` Restarts)
![Kubernetes Status](docs/screenshots/k8s-status.png)

### 3. Robot Framework API & RBAC Report (15/15 Passed)
![Robot Framework Report](docs/screenshots/robot-report.png)

### 4. Playwright E2E UI Report (7/7 Passed)
![Playwright Report](docs/screenshots/playwright-report.png)

### 5. Jenkins CI/CD Pipeline (`#5` All Green — 1m 7s)
![Jenkins Pipeline Stages](docs/screenshots/jenkins-pipeline.png)

## Tài khoản Demo (DataSeeder tự động tạo)

- **Lễ tân (`RECEPTIONIST`):** `receptionist` / `Recep@123` — quản lý bệnh nhân (CRUD), đặt lịch & hủy lịch.
- **Bác sĩ (`DOCTOR`):** `doctor` / `Doctor@123` — xem bệnh nhân/lịch khám, hoàn thành khám kèm ghi chú & hủy lịch.

## Test Pyramid (3 tầng kiểm thử)

1. **Unit Tests (12 cases):** `backend/src/test/java/com/minihis/` — chạy tự động ngay trong multi-stage Docker build (`mvn test`).
2. **API & RBAC Tests (15 cases):** `tests/robot/tests/` (`01_auth_api.robot`, `02_patients_api.robot`, `03_appointments_api.robot`).
3. **E2E UI Tests (7 cases):** `tests/playwright/tests/` (`auth.spec.ts`, `patients.spec.ts`, `appointments.spec.ts`).

## Hướng dẫn chạy nhanh (Windows PowerShell)

### 1. Build Backend (kèm chạy 12 Unit Tests) & Frontend
```powershell
docker build -t mini-his-backend:local ./backend
docker build -t mini-his-frontend:local ./frontend
```

### 2. Triển khai lên Docker Desktop Kubernetes
*(Yêu cầu bật **Docker Desktop → Settings → Kubernetes → Enable Kubernetes**)*
```powershell
kubectl apply -f k8s/
kubectl rollout status deployment/postgres deployment/backend deployment/frontend -n mini-his
kubectl get pods,svc,pvc -n mini-his
```
Mở ứng dụng tại: `http://localhost:30080`

> **Lưu ý cho Docker Desktop bản mới (chế độ `kind` / `desktop-control-plane`):** nếu trình duyệt báo `ERR_CONNECTION_REFUSED` ở cổng `30080`, mở 1 cửa sổ PowerShell riêng chạy:
> ```powershell
> kubectl port-forward svc/frontend-service 30080:80 -n mini-his
> ```
> *(Jenkins pipeline đã tự quản lý `port-forward` nội bộ nên không cần mở thủ công khi chạy CI/CD.)*

Xem bài tập scale, rolling update, rollback & 3 lỗi kinh điển tại: [k8s/TROUBLESHOOTING.md](k8s/TROUBLESHOOTING.md)

### 3. Chạy Robot Framework API Tests
```powershell
python -m pip install -r tests/robot/requirements.txt
robot --variable BASE_URL:http://localhost:30080/api --outputdir reports/robot tests/robot/tests
```
Mở báo cáo: `reports/robot/report.html`

### 4. Chạy Playwright E2E UI Tests
```powershell
cd tests/playwright
npm install
npx playwright install chromium
$env:BASE_URL="http://localhost:30080"
npx playwright test
```
Mở báo cáo: `npx playwright show-report`

### 5. Khởi chạy Jenkins CI/CD Pipeline
Xem hướng dẫn chi tiết tại: [jenkins/SETUP.md](jenkins/SETUP.md)
```powershell
.\jenkins\prepare-kubeconfig.ps1
docker compose -f jenkins/docker-compose.yml up -d --build
```
Mở Jenkins tại: `http://localhost:8090`

### 6. Push lên GitHub
```powershell
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

## Gợi ý Bullet Points đưa vào CV

- Built a 3-tier **Mini Hospital Information System (Mini HIS)** using **Java 17 (Spring Boot 3, JWT/RBAC)**, **React (TypeScript, Nginx)**, and **PostgreSQL**, containerized with multi-stage **Dockerfiles** (non-root runtime).
- Implemented a **3-layer Test Pyramid**: **12 JUnit 5/Mockito/MockMvc** backend unit tests, **Robot Framework** keyword-driven API/RBAC acceptance suites with automated teardown, and **Playwright (TypeScript)** E2E UI suites using the **Page Object Model**.
- Deployed the application on **Kubernetes** with `Namespace`, `ConfigMap`, `Secret`, `PVC`, `startup/readiness/liveness` probes, resource limits, rolling updates, and rollback procedures.
- Automated the end-to-end **CI/CD pipeline** in **Jenkins** (Declarative `Jenkinsfile`, Dockerized setup, Poll SCM, sibling Playwright runner, HTML/JUnit reporting, and automatic `kubectl rollout undo` on test failure).

## Tiến độ triển khai

- [x] Giai đoạn 1: Khởi tạo Git & khung dự án
- [x] Giai đoạn 2: Backend Spring Boot 3 + JWT + RBAC + Unit Tests
- [x] Giai đoạn 3: Frontend React + TypeScript + Nginx proxy
- [x] Giai đoạn 4: Kubernetes Manifests & Troubleshooting
- [x] Giai đoạn 5: Robot Framework API & RBAC Tests
- [x] Giai đoạn 6: Playwright E2E UI Tests (Page Object Model)
- [x] Giai đoạn 7: Jenkins CI/CD Pipeline & Auto-Rollback
- [x] Giai đoạn 8: Hoàn thiện tài liệu CV & sẵn sàng push GitHub
