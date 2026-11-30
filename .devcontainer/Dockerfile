FROM mcr.microsoft.com/devcontainers/base:debian

USER root
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        bash \
        build-essential \
        ca-certificates \
        curl \
        dnsutils \
        git \
        iproute2 \
        iputils-ping \
        jq \
        lsof \
        nodejs \
        npm \
        openssh-client \
        procps \
        python3 \
        strace \
        unzip \
        wget \
    && npm install --global pnpm@latest-12 \
    && rm -rf /var/lib/apt/lists/*

USER vscode
RUN node --version && npm --version && pnpm --version