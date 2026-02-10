#!/bin/bash

# Fix authentication in all API routes

for file in $(find src/app/api -name "route.ts"); do
  echo "Processing $file..."

  # Replace the old auth pattern with new one
  sed -i '/\/\/ 개발 환경: x-test-user 헤더로 사용자 확인/,/if (!userId) {/{
    /\/\/ 개발 환경: x-test-user 헤더로 사용자 확인/c\    \/\/ NextAuth 세션 확인\n    const session = await getServerSession(authOptions);\n\n    if (!session?.user) {\n      return NextResponse.json({ error: '\''인증이 필요합니다'\'' }, { status: 401 });\n    }\n\n    const userId = session.user.id;\n    const userRole = session.user.role;\n    const userEmployeeId = session.user.employeeId;
    /const testUser = request.headers.get/d
    /let userId: string \| undefined;/d
    /let userRole:/d
    /let userEmployeeId:/d
    /if (process.env.NODE_ENV/,/}/d
    /if (!userId) {/d
  }' "$file"
done

echo "Done!"
