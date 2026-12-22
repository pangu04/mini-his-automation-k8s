# Mini HIS — QA Automation & CI/CD Platform

![Java 17](https://img.shields.io/badge/Java-17-orange?logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.5-6DB33F?logo=springboot)
![React](https://img.shields.io/badge/React-18%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Robot Framework](https://img.shields.io/badge/Robot%20Framework-7.1-000000?logo=robotframework)
![Playwright](https://img.shields.io/badge/Playwright-1.49-2EAD33?logo=playwright)
![Kubernetes](https://img.shields.io/badge/Kubernetes-Docker%20Desktop-326CE5?logo=kubernetes)
![Jenkins](https://img.shields.io/badge/Jenkins-CI%2FCD-D24939?logo=jenkins)

A 3-tier **Mini Hospital Information System (Mini HIS)** engineered with a full **3-layer automated testing pyramid** (Unit, API/RBAC, E2E UI), containerized with multi-stage Docker builds, deployed on **Kubernetes**, and delivered through a **Jenkins** Declarative Pipeline with automatic rollback.

---

## Architecture

```mermaid
flowchart LR
    GIT["GitHub"] --> JENKINS["Jenkins (Docker)\nDeclarative Pipeline"]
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

---

## Key Features & Business Rules

- **Stateless JWT Authentication & RBAC** (`BCrypt` password hashing, `401`/`403` JSON error responses)
  - **`RECEPTIONIST`**: Manage patients (CRUD & search), schedule appointments, cancel `PENDING` appointments.
  - **`DOCTOR`**: View patients and appointments, complete `PENDING` appointments with diagnosis notes, cancel `PENDING` appointments.
- **Patient Management**: Auto-generated patient code (`BN0001`, ...), Vietnamese phone validation (`^0\d{8,10}$`), search by name/phone/code, deletion blocked (`409 Conflict`) when active `PENDING` appointments exist.
- **Appointment Lifecycle**: Strict state transitions (`PENDING → COMPLETED` or `PENDING → CANCELLED`; invalid reverse transitions return `409 Conflict`), enforces target assignee holds `DOCTOR` role (`400 Bad Request`).
- **Consistent Error Contract**: Centralized `@RestControllerAdvice` returning `{ timestamp, status, error, message }`.
- **Idempotent Data Seeding**: Automatically initializes demo accounts and sample clinical records on an empty database.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Backend** | Java 17, Spring Boot 3.3, Spring Security (JWT), Spring Data JPA, Bean Validation, Maven |
| **Frontend** | React 18, TypeScript, Vite, Nginx (SPA fallback + `/api` reverse proxy) |
| **Database** | PostgreSQL 16 (persisted via Kubernetes `PersistentVolumeClaim`) |
| **Unit Testing** | JUnit 5, Mockito, Spring Boot `MockMvc` |
| **API / Acceptance Testing** | Robot Framework 7.1, `RequestsLibrary` (keyword-driven with teardown) |
| **E2E UI Testing** | Playwright 1.49 (TypeScript, Page Object Model, HTML & JUnit reporting, trace/video on failure) |
| **Container & Orchestration** | Multi-stage Dockerfiles (non-root backend runtime), Kubernetes (`Namespace`, `ConfigMap`, `Secret`, `PVC`, probes, resource limits) |
| **CI/CD** | Dockerized Jenkins LTS, Declarative `Jenkinsfile`, sibling Playwright runner, HTML/JUnit publishers, Poll SCM, automated `kubectl rollout undo` |

---

## Project Structure

```text
mini-his-automation-k8s/
├── backend/                     # Spring Boot 3 REST API + multi-stage Dockerfile (deps -> test -> build -> runtime)
│   └── src/
│       ├── main/java/com/minihis/   # config, controller, dto, entity, exception, repository, security, service
│       └── test/java/com/minihis/   # PatientServiceTest, AppointmentServiceTest, PatientControllerTest
├── frontend/                    # React + TypeScript + Vite SPA + Nginx reverse proxy Dockerfile
│   └── src/                     # api, components, pages (Login, Patients, Appointments), AuthContext
├── k8s/                         # Ordered Kubernetes manifests (00-namespace .. 05-frontend) + TROUBLESHOOTING.md
├── tests/
│   ├── robot/                   # Keyword-driven API & RBAC test suites (resources/, tests/)
│   └── playwright/              # E2E UI test suites using Page Object Model (pages/, tests/)
├── jenkins/                     # Custom Jenkins Dockerfile, docker-compose.yml, kubeconfig helper, SETUP.md
├── docs/screenshots/            # Verified runtime and reporting screenshots
└── Jenkinsfile                  # End-to-end Declarative CI/CD pipeline
```

---

## Test Strategy (3-Layer Pyramid)

| Layer | Tool | Cases | What It Verifies | Latest Run |
|---|---|---:|---|---|
| **Unit** | JUnit 5, Mockito, MockMvc | 12 | Service logic without DB, state transitions, phone validation (`400`), auth (`401`), RBAC (`403`) | **12 / 12 Passed** |
| **API / BDD** | Robot Framework (`RequestsLibrary`) | 15 | Health check, JWT login/security, full patient CRUD & search, cross-role appointment workflow, invalid transitions (`409`), automated cleanup | **15 / 15 Passed** |
| **E2E UI** | Playwright (TypeScript, POM) | 7 | Route protection, role-based UI visibility, patient CRUD & validation modal, Receptionist-to-Doctor end-to-end flow | **7 / 7 Passed** |

---

## CI/CD Pipeline (Jenkins)

Each run executes the following stages automatically via [Jenkinsfile](Jenkinsfile):

1. **Checkout** — pulls source from `main` (configured with `pollSCM('H/5 * * * *')`, optional GitHub webhook via Smee.io).
2. **Build & Unit Test (Parallel)** — builds `mini-his-backend` (executing all 12 Maven unit tests inside the multi-stage build) and `mini-his-frontend`.
3. **Deploy to Kubernetes** — applies `k8s/` manifests and rolls out images tagged with `build-<BUILD_NUMBER>`.
4. **Wait for Rollout & Healthcheck** — verifies rollout completion for `postgres`, `backend`, and `frontend`, then probes `/api/health` via a self-managed `kubectl port-forward`.
5. **Robot Framework API Tests** — runs API/RBAC suites and exports `xunit.xml` + HTML report.
6. **Playwright E2E UI Tests** — runs Chromium E2E tests in an isolated `mcr.microsoft.com/playwright:v1.49.1-noble` sibling container sharing the Jenkins network namespace.
7. **Post Actions** — always archives and publishes JUnit XML + HTML reports; automatically triggers `kubectl rollout undo` on failure when `AUTO_ROLLBACK` is enabled.

---

## Screenshots

### Application UI (Role-Based Views)

| Login | Receptionist (`RECEPTIONIST`) | Doctor (`DOCTOR`) |
|---|---|---|
| ![Login](docs/screenshots/login.png) | ![Receptionist UI](docs/screenshots/ui-app-receptionist.png) | ![Doctor UI](docs/screenshots/ui-app-doctor.png) |

### Kubernetes Deployment (`namespace: mini-his`, `0` Restarts)

![Kubernetes Status](docs/screenshots/k8s-status.png)

### Robot Framework API & RBAC Report (`15/15 Passed`)

![Robot Framework Report](docs/screenshots/robot-report.png)

### Playwright E2E UI Report (`7/7 Passed`)

![Playwright Report](docs/screenshots/playwright-report.png)

### Jenkins Pipeline Stages (`#5` All Green — `1m 7s`)

![Jenkins Pipeline Stages](docs/screenshots/jenkins-pipeline.png)

---

## Getting Started

### Prerequisites

- **Docker Desktop** with **Kubernetes** enabled (`Settings → Kubernetes → Enable Kubernetes`)
- **Python 3.11+** (to run Robot Framework locally)
- **Node.js 20+** (to run Playwright locally)

### 1. Build Images & Run Backend Unit Tests

```powershell
docker build -t mini-his-backend:local ./backend
docker build -t mini-his-frontend:local ./frontend
```

### 2. Deploy to Kubernetes

```powershell
kubectl apply -f k8s/
kubectl rollout status deployment/postgres deployment/backend deployment/frontend -n mini-his
kubectl get pods,svc,pvc -n mini-his
```

Open `http://localhost:30080` in your browser.

> **Note (Docker Desktop kind-based Kubernetes):** If `localhost:30080` returns `ERR_CONNECTION_REFUSED`, forward the service port in a separate terminal:
> ```powershell
> kubectl port-forward svc/frontend-service 30080:80 -n mini-his
> ```
> The Jenkins pipeline manages its own internal `port-forward` automatically and does not require this step.

Operational commands for scaling, rolling updates, rollback, and diagnosing `ImagePullBackOff`, `CrashLoopBackOff`, and failing readiness probes are documented in [k8s/TROUBLESHOOTING.md](k8s/TROUBLESHOOTING.md).

### 3. Run Robot Framework API Tests

```powershell
python -m pip install -r tests/robot/requirements.txt
robot --variable BASE_URL:http://localhost:30080/api --outputdir reports/robot tests/robot/tests
```

### 4. Run Playwright E2E UI Tests

```powershell
cd tests/playwright
npm install
npx playwright install chromium
$env:BASE_URL="http://localhost:30080"
npx playwright test
npx playwright show-report
```

### 5. Launch Jenkins CI/CD

```powershell
.\jenkins\prepare-kubeconfig.ps1
docker compose -f jenkins/docker-compose.yml up -d --build
```

Access Jenkins at `http://localhost:8090`. Full setup and webhook instructions are available in [jenkins/SETUP.md](jenkins/SETUP.md).

---

## Demo Accounts

| Role | Username | Password | Permissions |
|---|---|---|---|
| `RECEPTIONIST` | `receptionist` | `Recep@123` | Patient CRUD & search, book/cancel appointments |
| `DOCTOR` | `doctor` | `Doctor@123` | View patients & appointments, complete/cancel appointments |

> **Security Note:** Values in `k8s/02-secret.yaml`, default JWT keys, and running Jenkins as `root` for local Docker socket access are intended strictly for local demonstration. Production deployments should use external secret management (e.g., Vault, Sealed Secrets) and dedicated non-root CI agents.
