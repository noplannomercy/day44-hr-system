import { Suspense } from 'react';
import { GoogleLoginButton } from '@/components/auth/google-login-button';
import { MockLoginForm } from '@/components/auth/mock-login-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-neutral-50 to-neutral-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold">HR 관리 시스템</CardTitle>
          <CardDescription>로그인하여 시스템을 이용하세요</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Suspense fallback={<div>Loading...</div>}>
            <GoogleLoginButton />
          </Suspense>

          {process.env.NODE_ENV === 'development' && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-muted-foreground">개발 환경 전용</span>
                </div>
              </div>
              <MockLoginForm />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
