#!/bin/bash
# fix-betty-everywhere.sh
# One-click migration from old findIntentInDB → new handleCustomerMessage
# Works on macOS + Linux (uses perl for in-place edit)

set -e  # stop on any error

echo "Fixing Betty imports across the entire monorepo..."
echo "   Old → findIntentInDB"
echo "   New → handleCustomerMessage"
echo ""

# 1. Fix direct imports of findIntentInDB
grep -rl "findIntentInDB" . --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.git |
  xargs perl -i -pe's/import\s*{\s*findIntentInDB\s*}.*/import { handleCustomerMessage } from ".\/nlp";/g'

# 2. Fix any destructured imports that include it (e.g., { something, findIntentInDB })
grep -rl "findIntentInDB" . --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.git |
  xargs perl -i -pe's/(import\s*\{[^}]*),\s*findIntentInDB(\s*\})/$1$2/g'  # removes it from list

# 3. Replace any direct calls: findIntentInDB(...) → handleCustomerMessage(...)
grep -rl "findIntentInDB(" . --include="*.ts" --include="*.tsx" --exclude-dir=node_modules --exclude-dir=.git |
  xargs perl -i -pe's/findIntentInDB\s*\(/handleCustomerMessage(/g'

# 4. Clean up any empty import lines left behind like: import {} from "./nlp";
perl -i -0777 -pe 's/import\s*{\s*}\s*from\s*['"'"'].\/nlp['"'"'];\n?//g' $(find . -name "*.ts" -o -name "*.tsx" | grep -v node_modules)

echo ""
echo "DONE! All old Betty code has been nuked."
echo "   → handleCustomerMessage is now used everywhere"
echo "   → Worker should compile"
echo "   → No more personality disorders"
echo ""
echo "Now restart your dev servers and watch Betty behave like a grown-up."
