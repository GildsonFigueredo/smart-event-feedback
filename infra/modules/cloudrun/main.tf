##############################################################
# Módulo Cloud Run – serviço da API REST
##############################################################

variable "project_id"           {}
variable "region"               {}
variable "image"                {}
variable "vpc_connector_id"     {}
variable "cloud_sql_instance"   {}
variable "db_name"              {}
variable "db_user"              {}
variable "db_password_secret"   {}
variable "service_account"      {}

resource "google_cloud_run_v2_service" "api" {
  name     = "feedback-api"
  location = var.region
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = var.service_account

    scaling {
      min_instance_count = 0
      max_instance_count = 10
    }

    vpc_access {
      connector = var.vpc_connector_id
      egress    = "PRIVATE_RANGES_ONLY"
    }

    containers {
      image = var.image

      ports { container_port = 8080 }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle          = true
        startup_cpu_boost = true
      }

      # ── Variáveis de ambiente ──
      env { name = "NODE_ENV";    value = "production" }
      env { name = "PORT";        value = "8080"        }
      env { name = "DB_DIALECT";  value = "postgres"    }
      env { name = "DB_NAME";     value = var.db_name   }
      env { name = "DB_USER";     value = var.db_user   }
      env {
        name = "CLOUD_SQL_INSTANCE"
        value = var.cloud_sql_instance
      }
      env {
        name = "DB_PASSWORD"
        value_source {
          secret_key_ref {
            secret  = var.db_password_secret
            version = "latest"
          }
        }
      }

      # Monta o socket do Cloud SQL
      volume_mounts {
        name       = "cloudsql"
        mount_path = "/cloudsql"
      }

      liveness_probe {
        http_get { path = "/health" }
        initial_delay_seconds = 15
        period_seconds        = 30
      }

      startup_probe {
        http_get { path = "/health" }
        initial_delay_seconds = 5
        failure_threshold     = 10
      }
    }

    volumes {
      name = "cloudsql"
      cloud_sql_instance {
        instances = [var.cloud_sql_instance]
      }
    }
  }

  lifecycle {
    ignore_changes = [
      template[0].containers[0].image   # gerenciado pelo CI/CD
    ]
  }
}

# Permite acesso público (não autenticado)
resource "google_cloud_run_v2_service_iam_member" "public" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.api.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}

output "service_url" { value = google_cloud_run_v2_service.api.uri }
