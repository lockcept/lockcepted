#!/usr/bin/env bash
set -euo pipefail

case "${1:-}" in
  prod)
    bucket=lockcept.kr
    distribution=EF0AP78I5OSFJ
    ;;
  stg)
    bucket=stg.lockcept.kr
    distribution=E2MVUQN5MC6M6X
    ;;
  *)
    echo 'Usage: bash scripts/deploy.sh {prod|stg}' >&2
    exit 2
    ;;
esac

site_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../public" && pwd)"
for required in index.html styles.css main.js; do
  test -s "$site_dir/$required" || { echo "Missing file: $required" >&2; exit 1; }
done
command -v aws >/dev/null || { echo 'AWS CLI is required.' >&2; exit 1; }

# Upload assets first and the entry point last. Keep old assets for cached pages.
# Re-upload to apply cache metadata consistently, including existing objects.
aws s3 cp "$site_dir/" "s3://$bucket/" --recursive \
  --exclude 'index.html' --exclude '.DS_Store' \
  --cache-control 'public,max-age=0,must-revalidate' --only-show-errors
aws s3 cp "$site_dir/index.html" "s3://$bucket/index.html" \
  --content-type 'text/html; charset=utf-8' \
  --cache-control 'public,max-age=0,must-revalidate' --only-show-errors

invalidation_id="$(aws cloudfront create-invalidation \
  --distribution-id "$distribution" --paths '/*' \
  --query 'Invalidation.Id' --output text)"
aws cloudfront wait invalidation-completed \
  --distribution-id "$distribution" --id "$invalidation_id"
printf 'Deployed: https://%s\n' "$bucket"
