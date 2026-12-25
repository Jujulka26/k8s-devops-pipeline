# K8s DevOps Pipeline

A full end-to-end DevOps pipeline built with open source tools, deploying a full-stack web application to Google Kubernetes Engine (GKE) with automated CI/CD, security scanning, and real-time monitoring.

## Screenshot

<img width="1127" height="622" alt="Screenshot 2026-05-10 081649" src="https://github.com/user-attachments/assets/5a1dcee5-62df-485d-8bc2-cf3129b90bfc" />

## Tech Stack

| Layer | Tool |
|---|---|
| Frontend | Angular + Vitest + Cypress |
| Backend | Spring Boot + JUnit + Mockito |
| Database | PostgreSQL 16 |
| Containerization | Docker + Docker Compose |
| Container Registry | GitHub Container Registry (GHCR) |
| Security Scanning | Snyk |
| Infrastructure | Terraform + GKE |
| Orchestration | Kubernetes (kubectl) |
| Monitoring | Prometheus + Grafana (Helm) |
| CI/CD | GitHub Actions |

## Pipeline Architecture

```
Push to main (pull requests run only the tests and an image build)
│
├── CI (ci.yml)
│   ├── JUnit & Mockito       — Spring Boot unit tests
│   ├── Vitest                — Angular unit tests
│   ├── Snyk                  — security vulnerability scan
│   └── Docker                — build & push images to GHCR, tagged with the commit
│
├── CD (cd.yml)               — started by hand from the Actions tab
│   ├── Terraform             — provision GKE cluster
│   ├── kubectl               — deploy the exact images CI built
│   └── Helm                  — deploy Prometheus + Grafana
│
└── E2E (e2e.yml)             — runs after CD passes
    └── Cypress               — end-to-end browser tests
```

## Project Structure

```
k8s-devops-pipeline/
├── backend/                  — Spring Boot REST API
├── frontend/                 — Angular SPA
├── k8s/                      — Kubernetes manifests
│   ├── backend-deployment.yaml
│   ├── frontend-deployment.yaml
│   └── db-deployment.yaml
├── terraform/                — GKE infrastructure
│   ├── main.tf
│   ├── variables.tf
│   └── outputs.tf
├── monitoring/               — Helm values for Prometheus + Grafana
│   └── values.yaml
└── .github/workflows/
    ├── ci.yml
    ├── cd.yml
    └── e2e.yml
```

---

## Local Development

### Prerequisites
- Docker Desktop (with Kubernetes enabled for local cluster)
- Node.js 24.15+
- Java 21
- gcloud CLI
- kubectl
- Helm
- Terraform

### Run with Docker Compose

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost |
| Backend | http://localhost:8080 |
| API documentation | http://localhost:8080/swagger-ui/index.html |
| PostgreSQL | localhost:5432 |

### Run without Docker

The backend needs a PostgreSQL database named `appdb` and a `JWT_SECRET` of at least 32 characters:

```bash
cd backend
JWT_SECRET=$(openssl rand -hex 32) ./mvnw spring-boot:run
```

```bash
cd frontend
npm ci
npm start                                               # http://localhost:4200
```

Database changes are Flyway scripts in `backend/src/main/resources/db/migration` and run when the backend starts.

---

## Step-by-Step Commands

### 1. Backend Testing (JUnit & Mockito)

```bash
cd backend
./mvnw test                                             # needs PostgreSQL, for example: docker compose up -d db
```

### 2. Frontend Testing (Vitest)

```bash
cd frontend
npm ci
npm test -- --watch=false
```

### 3. E2E Testing (Cypress)

Start the backend and frontend first.

```bash
cd frontend
npx cypress open                                        # interactive mode
npx cypress run                                         # headless mode
npx cypress run --spec cypress/e2e/register.cy.ts
npx cypress run --spec cypress/e2e/login.cy.ts
```

### 4. Security Scanning (Snyk)

Authenticate:
```bash
snyk auth
```

Scan frontend:
```bash
snyk test --file=frontend/package.json --severity-threshold=critical
```

Scan backend:
```bash
snyk test --file=backend/pom.xml --severity-threshold=critical
```

Monitor continuously (sends results to Snyk dashboard):
```bash
snyk monitor --file=frontend/package.json
snyk monitor --file=backend/pom.xml
```

### 5. Docker

Build images:
```bash
docker compose build
```

Push to GHCR:
```bash
docker tag k8s-devops-pipeline-backend ghcr.io/<your-username>/k8s-devops-pipeline-backend:latest
docker tag k8s-devops-pipeline-frontend ghcr.io/<your-username>/k8s-devops-pipeline-frontend:latest
docker push ghcr.io/<your-username>/k8s-devops-pipeline-backend:latest
docker push ghcr.io/<your-username>/k8s-devops-pipeline-frontend:latest
```

### 6. Terraform (GKE Infrastructure)

```bash
cd terraform
terraform init
terraform plan
terraform apply -auto-approve
```

### 7. Kubernetes (kubectl)

Authenticate to GKE:
```bash
gcloud auth login
gcloud container clusters get-credentials k8s-devops-cluster --region asia-southeast1 --project k8s-devops-pipeline
```

Create the secrets once (the pipeline does this by itself):
```bash
kubectl create secret generic app-secrets \
  --from-literal=db-password="$(openssl rand -hex 24)" \
  --from-literal=jwt-secret="$(openssl rand -hex 32)"
```

Deploy application:
```bash
kubectl apply -f k8s/
```

Check status:
```bash
kubectl get pods
kubectl get svc
kubectl get nodes
```

Check logs:
```bash
kubectl logs <pod-name>
kubectl describe pod <pod-name>
```

Check resource usage:
```bash
kubectl top pods
kubectl top nodes
```

Wait for rollout:
```bash
kubectl rollout status deployment/backend
kubectl rollout status deployment/frontend
kubectl rollout status deployment/db
```

### 8. Monitoring (Prometheus + Grafana via Helm)

Add Helm repo:
```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
```

Install monitoring stack:
```bash
helm upgrade --install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  -f monitoring/values.yaml \
  --set grafana.adminPassword=<your-password> \
  --wait --timeout 5m
```

Get Grafana public IP:
```bash
kubectl get svc -n monitoring
```

Check monitoring pods:
```bash
kubectl get pods -n monitoring
```

---

## GitHub Actions Secrets Required

> **Cost:** running the CD workflow (Actions > CD > Run workflow) creates or updates a GKE cluster, which Google Cloud bills for. Pushing to `main` only tests and builds the images. See [Cleanup](#cleanup-stop-gcp-billing).

| Secret | Description |
|---|---|
| `GCP_SA_KEY` | GCP service account key (JSON) |
| `GHCR_PAT` | GitHub personal access token for GHCR |
| `SNYK_TOKEN` | Snyk API token |
| `GRAFANA_ADMIN_PASSWORD` | Grafana admin password |

---

## Cleanup (Stop GCP Billing)

**1. Delete Kubernetes resources:**
```bash
kubectl delete -f k8s/
kubectl delete namespace monitoring
```

**2. Destroy the GKE cluster:**
```bash
cd terraform
terraform destroy -auto-approve
```

**3. Verify nothing is running:**
```bash
gcloud container clusters list --project k8s-devops-pipeline
```
Should return empty. If empty — you are not being charged anymore.

