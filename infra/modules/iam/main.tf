##############################################################
# Módulo IAM – Service Accounts e permissões
##############################################################

variable "project_id"         {}
variable "cloud_run_sa_email" {}

# Service Account para o Cloud Run
resource "google_service_account" "cloud_run" {
  account_id   = "feedback-cloudrun-sa"
  display_name = "Smart Event Feedback – Cloud Run SA"
}

# Permissão para acessar Cloud SQL
resource "google_project_iam_member" "cloud_sql_client" {
  project = var.project_id
  role    = "roles/cloudsql.client"
  member  = "serviceAccount:${google_service_account.cloud_run.email}"
}

# Permissão para ler secrets
resource "google_project_iam_member" "secret_accessor" {
  project = var.project_id
  role    = "roles/secretmanager.secretAccessor"
  member  = "serviceAccount:${google_service_account.cloud_run.email}"
}

# Permissão para escrever logs
resource "google_project_iam_member" "log_writer" {
  project = var.project_id
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.cloud_run.email}"
}

# Permissão para escrever métricas
resource "google_project_iam_member" "metric_writer" {
  project = var.project_id
  role    = "roles/monitoring.metricWriter"
  member  = "serviceAccount:${google_service_account.cloud_run.email}"
}

# Grupo de Administradores (substitua pelo e-mail real do grupo)
resource "google_project_iam_member" "admin_group" {
  project = var.project_id
  role    = "roles/editor"
  member  = "group:admins@seudominio.com"
}

# Grupo de Desenvolvedores
resource "google_project_iam_member" "dev_group" {
  project = var.project_id
  role    = "roles/run.developer"
  member  = "group:devs@seudominio.com"
}

output "cloud_run_sa_email" { value = google_service_account.cloud_run.email }
