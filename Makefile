SHELL := /bin/bash

comma := ,
empty :=
space := $(empty) $(empty)

SERVER_IP ?= 52.69.164.172
SSH_USER ?= ubuntu
SSH_KEY_PATH ?= /tmp/araya_dev_id_ed25519
# ssh-format=openssh: op otherwise returns PKCS#8, which OpenSSH cannot load
# for ed25519 keys.
OP_PRIVATE_KEY_REF ?= op://Private/default/private key?ssh-format=openssh

REMOTE_ROOT ?= /var/www/araya.dev
LOCAL_ROOT ?= .
RSYNC_FLAGS ?= --delete -r
RSYNC_COMMON := rsync ${RSYNC_FLAGS} -e "ssh -i ${SSH_KEY_PATH}"

LOG_DIR ?= ./logs/prod

.DEFAULT_GOAL := help

.PHONY: help
help:
	@printf "\nUsage: make <target> [VAR=value]\n\n"
	@printf "Common variables:\n"
	@printf "  SERVER_IP=%s\n" "${SERVER_IP}"
	@printf "  SSH_USER=%s\n" "${SSH_USER}"
	@printf "  SSH_KEY_PATH=%s\n\n" "${SSH_KEY_PATH}"
	@printf "Targets:\n"
	@awk 'BEGIN {FS = ":.*## "}; /^[a-zA-Z0-9_.-]+:.*## / {printf "  %-20s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

.PHONY: ssh
ssh: sshkey ## Connect to the production server via SSH
	ssh -i ${SSH_KEY_PATH} ${SSH_USER}@${SERVER_IP}

.PHONY: sshkey
sshkey: ## Load the private key from 1Password into a temporary file
	@command -v op >/dev/null || (echo "1Password CLI (op) is required." && exit 1)
	@test -n "${OP_PRIVATE_KEY_REF}" || (echo "Set OP_PRIVATE_KEY_REF=op://<vault>/<item>/<field>" && exit 1)
	@op read "${OP_PRIVATE_KEY_REF}" > ${SSH_KEY_PATH}
	@chmod 600 ${SSH_KEY_PATH}

.PHONY: download-access-log
download-access-log: sshkey ## Download access logs to ./logs/prod
	mkdir -p ${LOG_DIR}
	scp -i ${SSH_KEY_PATH} '${SSH_USER}@${SERVER_IP}:/var/logs/*access*' ${LOG_DIR}/

.PHONY: upload-h2oconf
upload-h2oconf: sshkey ## Upload the h2o config, systemd unit, certbot hook and logrotate rule to the server
	${RSYNC_COMMON} --rsync-path="sudo rsync" ./conf/h2o/ ${SSH_USER}@${SERVER_IP}:/etc/h2o/
	ssh -i ${SSH_KEY_PATH} ${SSH_USER}@${SERVER_IP} 'set -e; \
		sudo mkdir -p /var/logs; \
		sudo install -m644 /etc/h2o/h2o.service /etc/systemd/system/h2o.service; \
		sudo install -D -m755 /etc/h2o/reload-after-renewal /etc/letsencrypt/renewal-hooks/deploy/reload-h2o; \
		sudo install -m644 /etc/h2o/logrotate /etc/logrotate.d/h2o; \
		sudo systemctl daemon-reload'

.PHONY: upload-scripts
upload-scripts: sshkey ## Upload scripts directory contents to /scripts
	scp -r -i ${SSH_KEY_PATH} ./scripts/* ${SSH_USER}@${SERVER_IP}:/scripts

.PHONY: upload-makefile
upload-makefile: sshkey ## Upload Makefile to the server repository
	scp -r -i ${SSH_KEY_PATH} ./Makefile ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/

.PHONY: deploy-all
deploy-all: sshkey ## Deploy the full repository (excluding node_modules)
	${RSYNC_COMMON} --exclude "**/node_modules" ${LOCAL_ROOT}/ ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/

.PHONY: deploy-www
deploy-www: sshkey ## Deploy www.araya.dev
	${RSYNC_COMMON} ./www.araya.dev/ ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/www.araya.dev/

.PHONY: deploy-pg
deploy-pg: sshkey ## Deploy playground.araya.dev
	${RSYNC_COMMON} ./playground.araya.dev/ ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/playground.araya.dev/

.PHONY: deploy-myip
deploy-myip: sshkey ## Build myip.araya.dev on the server, install it and restart its systemd service
	${RSYNC_COMMON} --exclude target ./myip.araya.dev/ ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/myip.araya.dev/
	ssh -i ${SSH_KEY_PATH} ${SSH_USER}@${SERVER_IP} 'set -e; \
		cd ${REMOTE_ROOT}/myip.araya.dev/myip-araya-dev; \
		PATH="$$HOME/.cargo/bin:$$PATH" cargo build --release --locked; \
		sudo install -m755 target/release/myip-araya-dev /usr/local/bin/myip; \
		sudo install -m644 ../myip.service /etc/systemd/system/myip.service; \
		sudo systemctl daemon-reload; \
		sudo systemctl enable --quiet myip; \
		sudo systemctl restart myip; \
		systemctl is-active myip'

.PHONY: blog-dev
blog-dev: ## Start the blog watch server
	cd blog.araya.dev && yarn run watch &
	docker-compose up --build

.PHONY: blog-build
blog-build: ## Build blog content
	cd blog.araya.dev && yarn run build && cd ..

.PHONY: deploy-blog
deploy-blog: sshkey ## Deploy blog dist output
	${RSYNC_COMMON} ./blog.araya.dev/dist/ ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/blog.araya.dev/dist

.PHONY: deploy-editor
deploy-editor: ## Deploy editor.araya.dev to Cloudflare Workers
	cd editor.araya.dev && pnpm install --frozen-lockfile && pnpm run deploy

.PHONY: deploy-nevertls
deploy-nevertls: sshkey ## Deploy nevertls.araya.dev
	${RSYNC_COMMON} ./nevertls.araya.dev/ ${SSH_USER}@${SERVER_IP}:${REMOTE_ROOT}/nevertls.araya.dev/

.PHONY: start-dev
start-dev: ## Start development Docker containers
	docker-compose build && docker-compose up -d

.PHONY: start-prod
start-prod: ## Enable and start production h2o
	sudo systemctl enable --now h2o

.PHONY: restart-prod
restart-prod: ## Gracefully reload production h2o
	sudo systemctl reload h2o

CERT_WEBROOT := /var/www/araya.dev/www.araya.dev
CERT_DOMAINS := araya.dev playground.araya.dev blog.araya.dev myip.araya.dev
# The server runs certbot 0.31, which saves --webroot-path for only the last
# -d it was given and then fails to renew the others, so every name is mapped
# explicitly. Running this target fixes a renewal config broken that way.
CERT_WEBROOT_MAP := {$(subst $(space),$(comma),$(foreach d,$(CERT_DOMAINS),"$(d)":"$(CERT_WEBROOT)"))}

.PHONY: certificate
certificate: ## Issue/renew araya.dev certificates with certbot (run on the server)
	sudo certbot certonly \
	--expand \
	--webroot \
	--webroot-map '$(CERT_WEBROOT_MAP)' \
	--agree-tos \
	--non-interactive \
	--cert-name araya.dev
