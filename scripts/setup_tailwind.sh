#!/bin/bash
set -e

echo "🚀 Setting up Tailwind CSS in apps/web..."

cd apps/web

# 1️⃣ Install Tailwind + PostCSS + Autoprefixer
pnpm add -D tailwindcss postcss autoprefixer

# 2️⃣ Initialize Tailwind config and PostCSS config
npx tailwindcss init -p

# 3️⃣ Configure Tailwind content paths
cat > tailwind.config.js <<'EOF'
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
EOF

# 4️⃣ Configure PostCSS (ensure file exists)
cat > postcss.config.js <<'EOF'
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
EOF

# 5️⃣ Replace or patch CSS entry file with Tailwind directives
if [ -f src/index.css ]; then
  echo "Updating src/index.css..."
  cat > src/index.css <<'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom portal styles (if needed) below */
EOF
else
  echo "Creating src/index.css..."
  mkdir -p src
  cat > src/index.css <<'EOF'
@tailwind base;
@tailwind components;
@tailwind utilities;
EOF
fi

# 6️⃣ Confirm success
echo "✅ Tailwind CSS installed and configured for apps/web"
echo "👉 To start your web app: pnpm --filter web dev"
