pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '10'))
    }

    triggers {
        // Trigger tự động 100% local (không cần ngrok/public IP).
        // Có thể thay bằng GitHub Webhook (qua Smee.io) xem hướng dẫn tại jenkins/SETUP.md.
        pollSCM('H/5 * * * *')
    }

    parameters {
        string(name: 'BASE_URL', defaultValue: 'http://127.0.0.1:18080', description: 'URL nội bộ khi pipeline tự mở kubectl port-forward')
        string(name: 'IMAGE_TAG', defaultValue: '', description: 'Để trống sẽ tự dùng BUILD_NUMBER')
        booleanParam(name: 'RUN_ROBOT', defaultValue: true, description: 'Chạy bộ API/RBAC test bằng Robot Framework')
        booleanParam(name: 'RUN_PLAYWRIGHT', defaultValue: true, description: 'Chạy bộ E2E UI test bằng Playwright')
        booleanParam(name: 'AUTO_ROLLBACK', defaultValue: true, description: 'Tự động kubectl rollout undo nếu kiểm thử thất bại')
    }

    environment {
        KUBE_NAMESPACE   = 'mini-his'
        BACKEND_IMAGE    = 'mini-his-backend'
        FRONTEND_IMAGE   = 'mini-his-frontend'
        PLAYWRIGHT_IMAGE = 'mcr.microsoft.com/playwright:v1.49.1-noble'
        DEPLOYED_NEW_REV = 'false'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                script {
                    env.RESOLVED_TAG = params.IMAGE_TAG?.trim() ? params.IMAGE_TAG.trim() : "build-${env.BUILD_NUMBER}"
                    echo "Using image tag: ${env.RESOLVED_TAG}"
                }
            }
        }

        stage('Build & Unit Test') {
            parallel {
                stage('Backend Build + JUnit Tests') {
                    steps {
                        sh """
                            docker build -t ${BACKEND_IMAGE}:${env.RESOLVED_TAG} -t ${BACKEND_IMAGE}:local ./backend
                        """
                    }
                }
                stage('Frontend Build + Nginx') {
                    steps {
                        sh """
                            docker build -t ${FRONTEND_IMAGE}:${env.RESOLVED_TAG} -t ${FRONTEND_IMAGE}:local ./frontend
                        """
                    }
                }
            }
        }

        stage('Deploy to Kubernetes') {
            steps {
                script {
                    // Đánh dấu đã áp dụng revision mới để post.failure biết có nên rollback không
                    env.DEPLOYED_NEW_REV = 'true'
                }
                sh """
                    kubectl apply -f k8s/
                    kubectl set image deployment/backend backend=${BACKEND_IMAGE}:${env.RESOLVED_TAG} -n ${KUBE_NAMESPACE}
                    kubectl set image deployment/frontend frontend=${FRONTEND_IMAGE}:${env.RESOLVED_TAG} -n ${KUBE_NAMESPACE}
                """
            }
        }

        stage('Wait for Rollout & Healthcheck') {
            steps {
                sh """
                    kubectl rollout status deployment/postgres -n ${KUBE_NAMESPACE} --timeout=180s
                    kubectl rollout status deployment/backend -n ${KUBE_NAMESPACE} --timeout=180s
                    kubectl rollout status deployment/frontend -n ${KUBE_NAMESPACE} --timeout=120s
                    kubectl get pods,svc -n ${KUBE_NAMESPACE}

                    # Tự mở port-forward nội bộ (không phụ thuộc terminal ngoài Windows)
                    kubectl port-forward svc/frontend-service 18080:80 -n ${KUBE_NAMESPACE} >/tmp/pf-health.log 2>&1 &
                    PF_PID=\$!
                    trap 'kill \$PF_PID >/dev/null 2>&1 || true' EXIT

                    echo "Probing http://127.0.0.1:18080/api/health ..."
                    for i in \$(seq 1 15); do
                        if curl -fsS "http://127.0.0.1:18080/api/health" | grep -q '"status":"UP"'; then
                            echo "Backend healthcheck PASSED!"
                            exit 0
                        fi
                        sleep 2
                    done
                    echo "Backend healthcheck FAILED!"
                    cat /tmp/pf-health.log || true
                    exit 1
                """
            }
        }

        stage('Robot Framework API Tests') {
            when {
                expression { return params.RUN_ROBOT }
            }
            steps {
                sh """
                    rm -rf reports/robot
                    mkdir -p reports/robot

                    kubectl port-forward svc/frontend-service 18080:80 -n ${KUBE_NAMESPACE} >/tmp/pf-robot.log 2>&1 &
                    PF_PID=\$!
                    trap 'kill \$PF_PID >/dev/null 2>&1 || true' EXIT
                    sleep 2

                    robot \
                        --variable BASE_URL:http://127.0.0.1:18080/api \
                        --outputdir reports/robot \
                        --xunit xunit.xml \
                        tests/robot/tests
                """
            }
        }

        stage('Playwright E2E UI Tests') {
            when {
                expression { return params.RUN_PLAYWRIGHT }
            }
            steps {
                // Dùng docker create + docker cp và chia sẻ network với Jenkins container
                // để chạy ổn định trên cả Windows/Mac/Linux mà không cần port-forward thủ công
                sh """
                    rm -rf reports/playwright
                    mkdir -p reports/playwright

                    kubectl port-forward svc/frontend-service 18080:80 -n ${KUBE_NAMESPACE} >/tmp/pf-pw.log 2>&1 &
                    PF_PID=\$!
                    trap 'kill \$PF_PID >/dev/null 2>&1 || true' EXIT
                    sleep 2

                    CID="pw-minihis-${env.BUILD_NUMBER}"
                    docker rm -f "\$CID" >/dev/null 2>&1 || true

                    docker create --name "\$CID" \
                        --network container:mini-his-jenkins \
                        -e CI=true \
                        -e BASE_URL="http://127.0.0.1:18080" \
                        -w /work \
                        ${PLAYWRIGHT_IMAGE} \
                        sh -c "npm install --no-audit --no-fund && npx playwright test"

                    docker cp tests/playwright/. "\$CID":/work

                    set +e
                    docker start -a "\$CID"
                    PW_EXIT=\$?
                    set -e

                    docker cp "\$CID":/work/playwright-report reports/playwright/html 2>/dev/null || true
                    docker cp "\$CID":/work/test-results reports/playwright/test-results 2>/dev/null || true
                    docker rm -f "\$CID" >/dev/null 2>&1 || true

                    exit \$PW_EXIT
                """
            }
        }
    }

    post {
        always {
            // Lưu JUnit XML nếu có
            junit allowEmptyResults: true, testResults: 'reports/robot/xunit.xml, reports/playwright/test-results/junit.xml'

            // Lưu file artifact gốc để tải về xem lại
            archiveArtifacts allowEmptyArchive: true, artifacts: 'reports/**'

            // Publish HTML Reports ngay trên giao diện Jenkins
            script {
                if (fileExists('reports/robot/report.html')) {
                    publishHTML(target: [
                        allowMissing: true,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'reports/robot',
                        reportFiles: 'report.html',
                        reportName: 'Robot Framework API Report'
                    ])
                }
                if (fileExists('reports/playwright/html/index.html')) {
                    publishHTML(target: [
                        allowMissing: true,
                        alwaysLinkToLastBuild: true,
                        keepAll: true,
                        reportDir: 'reports/playwright/html',
                        reportFiles: 'index.html',
                        reportName: 'Playwright E2E UI Report'
                    ])
                }
            }
        }

        success {
            echo "SUCCESS: Mini HIS (${env.RESOLVED_TAG}) đã vượt qua toàn bộ kiểm thử và chạy ổn định trên Kubernetes!"
        }

        failure {
            script {
                echo "FAILURE: Pipeline thất bại ở bản ${env.RESOLVED_TAG}. Test reports vẫn được giữ lại."
                if (params.AUTO_ROLLBACK && env.DEPLOYED_NEW_REV == 'true') {
                    sh """
                        echo "Đang thực hiện Auto-Rollback về phiên bản ổn định trước đó..."
                        kubectl rollout undo deployment/backend -n ${KUBE_NAMESPACE} || true
                        kubectl rollout undo deployment/frontend -n ${KUBE_NAMESPACE} || true
                    """
                }
            }
        }
    }
}
