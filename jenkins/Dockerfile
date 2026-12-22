FROM jenkins/jenkins:lts-jdk17

USER root

# Cài Docker CLI, Python 3 venv, curl và công cụ cơ bản
RUN apt-get update && apt-get install -y --no-install-recommends \
        ca-certificates \
        curl \
        python3 \
        python3-pip \
        python3-venv \
        docker.io \
    && rm -rf /var/lib/apt/lists/*

# Cài kubectl đúng kiến trúc máy (amd64 / arm64)
RUN ARCH="$(dpkg --print-architecture)" \
    && KUBECTL_VERSION="$(curl -fsSL https://dl.k8s.io/release/stable.txt)" \
    && curl -fsSL -o /usr/local/bin/kubectl "https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/${ARCH}/kubectl" \
    && chmod +x /usr/local/bin/kubectl

# Cài Robot Framework trong Python virtualenv riêng (tránh xung đột gói hệ thống)
RUN python3 -m venv /opt/robot-venv \
    && /opt/robot-venv/bin/pip install --no-cache-dir \
        robotframework==7.1.1 \
        robotframework-requests==0.9.7

ENV PATH="/opt/robot-venv/bin:${PATH}"

# Cài sẵn các Jenkins plugins cần thiết
RUN jenkins-plugin-cli --plugins \
    workflow-aggregator \
    git \
    htmlpublisher \
    junit \
    credentials-binding \
    timestamper \
    ansicolor
