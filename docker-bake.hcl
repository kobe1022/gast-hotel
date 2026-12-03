# Aufruf:   docker buildx bake
#           docker buildx bake --print

# https://docs.docker.com/build/bake/reference

variable "VERSION" {
  default = "2026.11.1"
}

group "default" {
  targets = ["hardened"]
}

target "hardened" {
  context    = "."
  dockerfile = "Dockerfile"
  # "local" benutzt Docker Compose in extras/compose/gast
  tags = ["gast-hotel:local", "gast-hotel:${VERSION}-hardened"]
}
