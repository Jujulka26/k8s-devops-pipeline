<div align="center">

# K8s DevOps Pipeline

**From a push to a monitored app on Google Kubernetes Engine: tested, scanned, built and deployed with GitHub Actions**

<p>
  <a href="https://github.com/Jujulka26/k8s-devops-pipeline/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/Jujulka26/k8s-devops-pipeline/ci.yml?branch=main&style=flat-square&label=CI"></a>
  <a href="https://github.com/Jujulka26/k8s-devops-pipeline/actions/workflows/cd.yml"><img alt="CD" src="https://img.shields.io/github/actions/workflow/status/Jujulka26/k8s-devops-pipeline/cd.yml?branch=main&style=flat-square&label=CD"></a>
  <br>
  <img alt="Spring Boot 4" src="https://img.shields.io/badge/Spring%20Boot%204-6DB33F?style=flat-square&logo=springboot&logoColor=white">
  <img alt="Angular 22" src="https://img.shields.io/badge/Angular%2022-DD0031?style=flat-square&logo=angular&logoColor=white">
  <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL%2016-4169E1?style=flat-square&logo=postgresql&logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white">
  <img alt="Kubernetes" src="https://img.shields.io/badge/Kubernetes-326CE5?style=flat-square&logo=kubernetes&logoColor=white">
  <img alt="Terraform" src="https://img.shields.io/badge/Terraform-844FBA?style=flat-square&logo=terraform&logoColor=white">
  <img alt="Google Cloud" src="https://img.shields.io/badge/Google%20Cloud-4285F4?style=flat-square&logo=googlecloud&logoColor=white">
  <img alt="Prometheus" src="https://img.shields.io/badge/Prometheus-E6522C?style=flat-square&logo=prometheus&logoColor=white">
  <img alt="Grafana" src="https://img.shields.io/badge/Grafana-F46800?style=flat-square&logo=grafana&logoColor=white">
</p>

<p>
  <a href="#pipeline">Pipeline</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#cleanup-stop-gcp-billing">Cleanup</a>
</p>

</div>


A full-stack login app is the passenger, the pipeline is the project. Every change is tested, checked for known security problems, built into images and tried in a real browser. A deployment creates its own cluster with Terraform, rolls out the exact images that passed, and adds monitoring.

## Pipeline

```mermaid
flowchart TB
    push(["Push to main"]) --> CI
    pr(["Pull request"]) -. "same tests, no Snyk, nothing published" .-> CI
    subgraph CI ["CI"]
        direction LR
        unit["Unit tests<br/>JUnit, Mockito, Vitest"] --> scan["Security scan<br/>npm audit, Snyk"] --> build["Build images<br/>Docker"] --> cy["Browser tests<br/>Cypress"] --> ghcr[("GHCR<br/>tagged with the commit")]
    end
    subgraph CD ["CD, started by hand"]
        direction LR
        tf["Create cluster<br/>Terraform"] --> deploy["Roll out images<br/>kubectl"] --> mon["Monitoring<br/>Helm"]
    end
    CI --> CD
```

**Decisions worth knowing**

- **Browser tests come before release:** CI starts a temporary copy of the app from the new images and runs Cypress on it. The images are published only if that passes, so a version that fails in the browser cannot be deployed.
- **Exact images:** CD deploys the images tagged with the commit, never just `latest`, and stops before creating anything if CI has not built them.
- **Deploying is a choice:** a cluster costs money, so CD starts by hand. CI runs on every push to `main` and every pull request.
- **Secrets stay out of the repo:** the database password and JWT secret are made at the first deployment and kept in the cluster.
- **Database changes are versioned:** Flyway scripts run when the backend starts.
- **Health checks:** Kubernetes sends traffic to a pod only when it is ready, and restarts the backend when it stops answering.

## Architecture

```mermaid
flowchart LR
    user(["Browser"]) --> lb["Load balancer"]
    subgraph GKE ["GKE cluster"]
        lb --> fe["Frontend<br/>Angular, nginx"]
        fe -- "/api" --> be["Backend<br/>Spring Boot, JWT"]
        be --> db[("PostgreSQL 16<br/>5 GB disk")]
        prom["Prometheus"] --> graf["Grafana"]
    end
```

| Layer | Tools |
|---|---|
| Frontend | Angular, Vitest, Cypress |
| Backend | Spring Boot, JUnit, Mockito, Flyway |
| Database | PostgreSQL 16 |
| Containers | Docker, Docker Compose, GitHub Container Registry |
| Security | Snyk, npm audit |
| Infrastructure | Terraform, Google Kubernetes Engine, kubectl |
| Monitoring | Prometheus and Grafana, installed with Helm |

## Getting started

You need Docker. To run without Docker: Java 21, Node.js 24.15 or newer and PostgreSQL. To deploy: the gcloud CLI, kubectl, Helm and Terraform.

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

## Commands

The pipeline runs these by itself. Open a section to run a step by hand.

<details>
<summary><b>Backend tests (JUnit and Mockito)</b></summary>

```bash
cd backend
./mvnw test                                             # needs PostgreSQL, for example: docker compose up -d db
```

</details>

<details>
<summary><b>Frontend tests (Vitest)</b></summary>

```bash
cd frontend
npm ci
npm test -- --watch=false
```

</details>

<details>
<summary><b>End-to-end tests (Cypress)</b></summary>

Start the app with Docker Compose first, then use its address:

```bash
npx cypress run --config baseUrl=http://localhost       # from the frontend folder
```

Or start the backend and frontend without Docker:

```bash
cd frontend
npx cypress open                                        # interactive mode
npx cypress run                                         # headless mode
npx cypress run --spec cypress/e2e/register.cy.ts
npx cypress run --spec cypress/e2e/login.cy.ts
```

</details>

<details>
<summary><b>Security scan (Snyk)</b></summary>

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

</details>

<details>
<summary><b>Docker images</b></summary>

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

</details>

<details>
<summary><b>Create the GKE cluster (Terraform)</b></summary>

```bash
cd terraform
terraform init
terraform plan
terraform apply -auto-approve
```

</details>

<details>
<summary><b>Deploy and inspect (kubectl)</b></summary>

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

</details>

<details>
<summary><b>Monitoring (Helm)</b></summary>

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

</details>

## Pipeline secrets

Saved in the repository under **Settings > Secrets and variables > Actions**.

> [!WARNING]
> **This costs money.** Running the CD workflow (Actions > CD > Run workflow) creates or updates a GKE cluster, which Google Cloud bills for. Pushing to `main` only tests and builds the images. See [Cleanup](#cleanup-stop-gcp-billing).

| Secret | Description |
|---|---|
| `GCP_SA_KEY` | GCP service account key (JSON) |
| `GHCR_PAT` | GitHub personal access token for GHCR |
| `SNYK_TOKEN` | Snyk API token |
| `GRAFANA_ADMIN_PASSWORD` | Grafana admin password |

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
The list should be empty. Then nothing is running and Google Cloud stops charging for the cluster.

## Project structure

```
backend/             Spring Boot REST API
frontend/            Angular app and Cypress tests
k8s/                 Kubernetes manifests
terraform/           GKE cluster
monitoring/          Helm values for Prometheus and Grafana
.github/workflows/   ci.yml and cd.yml
docker-compose.yml   The whole app on your computer
```
