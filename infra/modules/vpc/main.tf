##############################################################
# Módulo VPC – rede privada + VPC Connector para Cloud Run
##############################################################

variable "project_id" {}
variable "region"     {}

resource "google_compute_network" "vpc" {
  name                    = "feedback-vpc"
  auto_create_subnetworks = false
}

resource "google_compute_subnetwork" "private" {
  name          = "feedback-private-subnet"
  ip_cidr_range = "10.0.0.0/24"
  region        = var.region
  network       = google_compute_network.vpc.id

  private_ip_google_access = true
}

# VPC Connector – permite Cloud Run alcançar Cloud SQL na rede privada
resource "google_vpc_access_connector" "connector" {
  name          = "feedback-connector"
  region        = var.region
  network       = google_compute_network.vpc.name
  ip_cidr_range = "10.8.0.0/28"
  min_instances = 2
  max_instances = 10
}

output "network_id"    { value = google_compute_network.vpc.id      }
output "network_name"  { value = google_compute_network.vpc.name    }
output "connector_id"  { value = google_vpc_access_connector.connector.id }
