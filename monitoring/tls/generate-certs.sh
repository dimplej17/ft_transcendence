#!/bin/sh
set -eu

# Local development CA and a certificate whose SANs cover the Compose services.
# Generated material lives under .secrets/ and is excluded from Git.
out="$(CDPATH= cd -- "$(dirname -- "$0")/../.." && pwd)/.secrets/monitoring-tls"
mkdir -p "$out"
chmod 700 "$(dirname -- "$out")"
if [ ! -s "$out/ca.key" ] && [ ! -s "$out/ca.crt" ]; then
  openssl genrsa -out "$out/ca.key" 3072
  openssl req -x509 -new -key "$out/ca.key" -sha256 -days 3650 \
    -subj "/CN=Transcendence Local Monitoring CA" -out "$out/ca.crt"
elif [ ! -s "$out/ca.key" ] || [ ! -s "$out/ca.crt" ]; then
  echo "Incomplete local CA in $out; restore both ca.key and ca.crt before continuing."
  exit 1
fi
[ -s "$out/server.key" ] || openssl genrsa -out "$out/server.key" 2048
cat > "$out/server.cnf" <<'EOF'
[req]
distinguished_name = dn
prompt = no
req_extensions = v3_req
[dn]
CN = transcendence-compose
[v3_req]
subjectAltName = @alt_names
[alt_names]
DNS.1 = localhost
DNS.2 = api
DNS.3 = db
DNS.4 = prometheus
DNS.5 = alertmanager
DNS.6 = node-exporter
DNS.7 = postgres-exporter
DNS.8 = blackbox-exporter
DNS.9 = cadvisor-tls
DNS.10 = grafana
DNS.11 = web
IP.1 = 127.0.0.1
EOF
openssl req -new -key "$out/server.key" -out "$out/server.csr" -config "$out/server.cnf"
openssl x509 -req -in "$out/server.csr" -CA "$out/ca.crt" -CAkey "$out/ca.key" \
  -CAcreateserial -out "$out/server.crt" -days 825 -sha256 \
  -extensions v3_req -extfile "$out/server.cnf"
chmod 600 "$out/ca.key"
# Rootless Docker maps host group IDs, so containers need read access via the
# file's other bit. The parent .secrets directory is private to this host user.
chmod 755 "$out"
chmod 644 "$out/server.key"
chmod 644 "$out/ca.crt" "$out/server.crt"
rm -f "$out/server.csr" "$out/server.cnf" "$out/ca.srl"
echo "Created local CA and Compose TLS certificate in $out"
