variable "project_id" {
  description = "ID do projeto GCP"
  type        = string
}

variable "region" {
  description = "Região GCP"
  type        = string
  default     = "us-central1"
}

variable "db_password" {
  description = "Senha do usuário do banco de dados"
  type        = string
  sensitive   = true
}

variable "api_image" {
  description = "Imagem Docker da API (ex: gcr.io/meu-projeto/feedback-api:latest)"
  type        = string
}
