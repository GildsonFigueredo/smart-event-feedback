##############################################################
# Módulo Cloud Storage – hospedagem do front-end estático
# com Cloud CDN habilitado via Backend Bucket
##############################################################

variable "project_id"  {}
variable "region"      {}
variable "bucket_name" {}

# Bucket público para o front-end
resource "google_storage_bucket" "frontend" {
  name          = var.bucket_name
  location      = "US"
  storage_class = "STANDARD"
  force_destroy = false

  website {
    main_page_suffix = "index.html"
    not_found_page   = "404.html"
  }

  cors {
    origin          = ["*"]
    method          = ["GET", "HEAD"]
    response_header = ["*"]
    max_age_seconds = 3600
  }

  uniform_bucket_level_access = true

  lifecycle_rule {
    action { type = "Delete" }
    condition { age = 365 }
  }
}

# Torna o bucket leitura pública
resource "google_storage_bucket_iam_member" "public_read" {
  bucket = google_storage_bucket.frontend.name
  role   = "roles/storage.objectViewer"
  member = "allUsers"
}

# Backend Bucket para o Cloud CDN
resource "google_compute_backend_bucket" "cdn" {
  name        = "feedback-cdn-backend"
  bucket_name = google_storage_bucket.frontend.name
  enable_cdn  = true

  cdn_policy {
    cache_mode        = "CACHE_ALL_STATIC"
    default_ttl       = 3600
    max_ttl           = 86400
    serve_while_stale = 86400
  }
}

# URL Map (necessário para o Load Balancer + CDN)
resource "google_compute_url_map" "frontend" {
  name            = "feedback-frontend-lb"
  default_service = google_compute_backend_bucket.cdn.id
}

resource "google_compute_target_https_proxy" "frontend" {
  name    = "feedback-https-proxy"
  url_map = google_compute_url_map.frontend.id
  # Descomente e configure um certificado gerenciado:
  # ssl_certificates = [google_compute_managed_ssl_certificate.cert.id]
}

output "bucket_name" { value = google_storage_bucket.frontend.name }
output "bucket_url"  { value = "https://storage.googleapis.com/${google_storage_bucket.frontend.name}" }
