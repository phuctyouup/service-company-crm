#!/usr/bin/env bash
set -e

echo "🧹 Cleaning and restructuring your monorepo..."

# 1. Backup the nested turborepo if it exists
if [ -d "my-turborepo" ]; then
  echo "📦 Backing up 'my-turborepo' -> 'my-turborepo_backup'"
  mv my-turborepo my-turborepo_backup
fi

# 2. Move over any useful apps/packages (optional)
if [ -d "my-turborepo_backup/apps/docs" ]; then
  echo "📄 Moving docs app to apps/docs"
  mkdir -p apps
  mv my-turborepo_backup/apps/docs apps/docs
fi

if [ -d "my-turborepo_backup/packages" ]; then
  echo "⚙️ Moving packages from backup"
  mkdir -p packages
  mv my-turborepo_backup/packages/* packages/ || true
fi

# 3. Clean redundant node_modules and lockfiles
echo "🧽 Removing old node_modules and lockfiles"
rm -rf node_modules
find apps -type d -name "node_modules" -prune -exec rm -rf {} +
rm -f pnpm-lock.yaml
rm -f my-turborepo_backup/pnpm-lock.yaml || true

# 4. Ensure pnpm-workspace.yaml is correct
echo "📁 Setting up pnpm-workspace.yaml"
cat > pnpm-workspace.yaml <<'YAML'
packages:
  - "apps/*"
  - "packages/*"
YAML

# 5. Create a turbo.json if missing
if [ ! -f "turbo.json" ]; then
  echo "⚙️ Creating turbo.json"
  cat > turbo.json <<'JSON'
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false
    },
    "lint": {},
    "test": {}
  }
}
JSON
fi

# 6. Create a base tsconfig.json if missing
if [ ! -f "tsconfig.json" ]; then
  echo "📘 Creating tsconfig.json"
  cat > tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "CommonJS",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "baseUrl": ".",
    "paths": {
      "@shared/*": ["packages/shared/src/*"]
    }
  },
  "include": ["apps", "packages"]
}
JSON
fi

# 7. Reinstall clean dependencies
echo "📦 Installing fresh dependencies..."
pnpm install

# 8. Approve Prisma and other native builds
echo "🔐 Approving build scripts..."
pnpm approve-builds

echo "✅ Migration complete!"
echo "Next steps:"
echo "  - Verify apps run: pnpm turbo run dev"
echo "  - Verify builds:   pnpm turbo run build"
echo "  - If everything looks good, you can remove my-turborepo_backup"
