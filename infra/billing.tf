##############################################################
# Billing Budget – Controle de Custos
##############################################################

variable "billing_account_id" {
  description = "ID da conta de faturamento do GCP"
  type        = string
  default     = "000000-AAAAAA-BBBBBB"
}

variable "monthly_budget_usd" {
  description = "Orçamento mensal em USD"
  type        = number
  default     = 50
}

resource "google_billing_budget" "monthly" {
  billing_account = var.billing_account_id
  display_name    = "Smart Event Feedback – Budget Mensal"

  budget_filter {
    projects = ["projects/${var.project_id}"]
  }

  amount {
    specified_amount {
      currency_code = "USD"
      units         = tostring(floor(var.monthly_budget_usd))
    }
  }

  threshold_rules { threshold_percent = 0.5  }   # 50% → alerta
  threshold_rules { threshold_percent = 0.8  }   # 80% → alerta
  threshold_rules { threshold_percent = 1.0  }   # 100% → alerta

  all_updates_rule {
    monitoring_notification_channels = []
    disable_default_iam_recipients   = false
  }
}
