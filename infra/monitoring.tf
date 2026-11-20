##############################################################
# Monitoramento – Alertas e Painel no Cloud Monitoring
##############################################################

variable "project_id"    {}
variable "notification_email" { default = "ops@seudominio.com" }

# Canal de notificação por e-mail
resource "google_monitoring_notification_channel" "email" {
  display_name = "Alerta por E-mail"
  type         = "email"
  labels = { email_address = var.notification_email }
}

# Alerta: latência P95 > 2 s no Cloud Run
resource "google_monitoring_alert_policy" "high_latency" {
  display_name = "API Latência Alta (P95 > 2s)"
  combiner     = "OR"
  conditions {
    display_name = "Cloud Run latência P95"
    condition_threshold {
      filter          = "resource.type=\"cloud_run_revision\" AND metric.type=\"run.googleapis.com/request_latencies\""
      comparison      = "COMPARISON_GT"
      threshold_value = 2000
      duration        = "60s"
      aggregations {
        alignment_period     = "60s"
        per_series_aligner   = "ALIGN_PERCENTILE_95"
        cross_series_reducer = "REDUCE_MEAN"
        group_by_fields      = ["resource.label.service_name"]
      }
    }
  }
  notification_channels = [google_monitoring_notification_channel.email.name]
}

# Alerta: taxa de erro 5xx > 5% 
resource "google_monitoring_alert_policy" "error_rate" {
  display_name = "API Taxa de Erro 5xx > 5%"
  combiner     = "OR"
  conditions {
    display_name = "Erros 5xx"
    condition_threshold {
      filter          = "resource.type=\"cloud_run_revision\" AND metric.type=\"run.googleapis.com/request_count\" AND metric.labels.response_code_class=\"5xx\""
      comparison      = "COMPARISON_GT"
      threshold_value = 5
      duration        = "60s"
      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_RATE"
      }
    }
  }
  notification_channels = [google_monitoring_notification_channel.email.name]
}

# Alerta: uso de CPU Cloud SQL > 80%
resource "google_monitoring_alert_policy" "db_cpu" {
  display_name = "Cloud SQL CPU > 80%"
  combiner     = "OR"
  conditions {
    display_name = "CPU CloudSQL"
    condition_threshold {
      filter          = "resource.type=\"cloudsql_database\" AND metric.type=\"cloudsql.googleapis.com/database/cpu/utilization\""
      comparison      = "COMPARISON_GT"
      threshold_value = 0.8
      duration        = "120s"
      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_MEAN"
      }
    }
  }
  notification_channels = [google_monitoring_notification_channel.email.name]
}
