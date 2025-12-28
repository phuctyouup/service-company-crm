#!/bin/bash
# Fix all console.log` and console.error` syntax errors
# Run this from your project root: /projects/customer-portal

# Fix auth.ts
sed -i "s/console\.log\`/console.log(\`/g" apps/api/src/routes/auth.ts

# Fix uploadTool.ts
sed -i "s/console\.log\`/console.log(\`/g" apps/api/src/routes/uploadTool.ts
sed -i "s/console\.error\`/console.error(\`/g" apps/api/src/routes/uploadTool.ts

# Fix passwordReset.ts
sed -i "s/console\.log\`/console.log(\`/g" apps/api/src/routes/passwordReset.ts

# Fix customers/documents.ts
sed -i "s/console\.log\`/console.log(\`/g" apps/api/src/routes/customers/documents.ts

# Fix betty/train.ts
sed -i "s/console\.log\`/console.log(\`/g" apps/api/src/routes/betty/train.ts

# Fix server.ts
sed -i "s/console\.log\`/console.log(\`/g" apps/api/src/server.ts

echo "✅ Fixed all console.log syntax errors"
echo ""
echo "Verifying fixes..."
grep -rn 'console\.[a-z]*`' apps/api/src/ --include="*.ts" | grep '`' || echo "✅ All syntax errors fixed!"
