#!/bin/bash
set -e

# Ensure shared path alias is correct in all tsconfig files
for file in $(find apps -name tsconfig.json) packages/shared/tsconfig.json; do
  echo "Fixing aliases in $file"
  jq '.compilerOptions.paths["@shared/*"] = ["../../packages/shared/src/*"]' "$file" > "$file.tmp" && mv "$file.tmp" "$file"
done

echo "✅ All TypeScript aliases fixed. You can now restart your servers."
