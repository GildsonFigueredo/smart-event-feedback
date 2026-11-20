##############################################################
# Módulo Cloud SQL – instância PostgreSQL gerenciada
##############################################################

variable "project_id"     {}
variable "region"         {}
variable "vpc_network_id" {}
variable "db_password"    { sensitive = true }

locals {
  db_name = "feedback_db"
  db_user = "feedback_user"
}

# Instância Cloud SQL
resource "google_sql_database_instance" "main" {
  name             = "feedback-db"
  database_version = "POSTGRES_15"
  region           = var.region

  settings {
    tier              = "db-f1-micro"   # ajuste para produção
    availability_type = "ZONAL"         # REGIONAL para HA

    backup_configuration {
      enabled                        = true
      start_time                     = "03:00"
      point_in_time_recovery_enabled = true
    }

    ip_configuration {
      ipv4_enabled    = false          # sem IP público
      private_network = var.vpc_network_id
    }

    database_flags {
      name  = "max_connections"
      value = "100"
    }

    maintenance_window {
      day  = 7   # domingo
      hour = 4
    }
  }

  deletion_protection = true
}

resource "google_sql_database" "db" {
  name     = local.db_name
  instance = google_sql_database_instance.main.name
}

resource "google_sql_user" "user" {
  name     = local.db_user
  instance = google_sql_database_instance.main.name
  password = var.db_password
}

# Armazena a senha no Secret Manager
resource "google_secret_manager_secret" "db_password" {
  secret_id = "feedback-db-password"
  replication { auto {} }
}

resource "google_secret_manager_secret_version" "db_password" {
  secret      = google_secret_manager_secret.db_password.id
  secret_data = var.db_password
}

output "connection_name"      { value = google_sql_database_instance.main.connection_name }
output "db_name"              { value = local.db_name }
output "db_user"              { value = local.db_user }
output "db_password_secret_id"{ value = google_secret_manager_secret.db_password.secret_id }
