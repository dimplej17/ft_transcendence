#!/bin/sh
set -eu

script_dir=$(dirname "$0")
cd "$script_dir/../.." || exit 1

secret_dir="$PWD/.secrets"
secret_file="$secret_dir/gmail_app_password"

mkdir -p "$secret_dir"
chmod 700 "$secret_dir"

if [ -d "$secret_file" ]; then
	if rmdir "$secret_file" 2>/dev/null; then
		:
	else
		echo "Cannot replace gmail_app_password: it is a non-empty directory." >&2
		exit 1
	fi
fi

touch "$secret_file"
chmod 644 "$secret_file"
