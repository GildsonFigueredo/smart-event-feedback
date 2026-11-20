##############################################################
# Smart Event Feedback – Terraform Root
# Orquestra todos os módulos do projeto no GCP
##############################################################

terraform {
  required_version = ">= 1.7"
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
    google-beta = {
      source  = "hashicorp/google-beta"
      version = "~> 5.0"
    }
    random = { source = "hashicorp/random"; version = "~> 3.6" }
  }

  # Remova o comentário abaixo para usar um bucket GCS como backend remoto
  # backend "gcs" {
  #   bucket = "SEU-BUCKET-TFSTATE"
  #   prefix = "smart-event-feedback/state"
  # }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

provider "google-beta" {
  project = var.project_id
  region  = var.region
}

##############################################################
# APIs necessárias
##############################################################
resource "google_project_service" "apis" {
  for_each = toset([
    "run.googleapis.com",
    "sqladmin.googleapis.com",
    "storage.googleapis.com",
    "vpcaccess.googleapis.com",
    "compute.googleapis.com",
    "secretmanager.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "monitoring.googleapis.com",
    "logging.googleapis.com",
    "billingbudgets.googleapis.com",
  ])
  service            = each.value
  disable_on_destroy = false
}

##############################################################
# Módulos
##############################################################

module "vpc" {
  source     = "./modules/vpc"
  project_id = var.project_id
  region     = var.region
}

module "sql" {
  source            = "./modules/sql"
  project_id        = var.project_id
  region            = var.region
  vpc_network_id    = module.vpc.network_id
  db_password       = var.db_password
  depends_on        = [module.vpc, google_project_service.apis]
}

module "storage" {
  source      = "./modules/storage"
  project_id  = var.project_id
  region      = var.region
  bucket_name = "${var.project_id}-frontend-${random_id.suffix.hex}"
}

module "iam" {
  source             = "./modules/iam"
  project_id         = var.project_id
  cloud_run_sa_email = module.iam.cloud_run_sa_email
}

module "cloudrun" {
  source              = "./modules/cloudrun"
  project_id          = var.project_id
  region              = var.region
  image               = var.api_image
  vpc_connector_id    = module.vpc.connector_id
  cloud_sql_instance  = module.sql.connection_name
  db_name             = module.sql.db_name
  db_user             = module.sql.db_user
  db_password_secret  = module.sql.db_password_secret_id
  service_account     = module.iam.cloud_run_sa_email
  depends_on          = [module.sql, module.iam, module.vpc, google_project_service.apis]
}

resource "random_id" "suffix" { byte_length = 4 }

##############################################################
# Outputs
##############################################################
output "api_url"        { value = module.cloudrun.service_url }
output "frontend_bucket"{ value = module.storage.bucket_url   }
output "db_connection"  { value = module.sql.connection_name   }
