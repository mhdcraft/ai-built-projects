import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '../api';
import { LoginMethods } from '../components/login-methods';
import { PasswordForm } from '../components/password-form';
import { ProfileNameForm } from '../components/profile-name-form';

export function ProfilePage() {
  // RequireAuth shows the skeleton and only renders this with a user.
  const { user } = useMe();
  if (!user) return null;

  return (
    <>
      <PageHeader title="پروفایل" />
      <div className="grid max-w-5xl items-start gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>مشخصات</CardTitle>
          </CardHeader>
          <CardContent>
            <ProfileNameForm user={user} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>روش‌های ورود</CardTitle>
          </CardHeader>
          <CardContent>
            <LoginMethods user={user} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>رمز عبور</CardTitle>
            {!user.hasPassword && (
              <CardDescription>
                حساب شما رمز عبور ندارد. با لینکی که به ایمیل شما فرستاده می‌شود می‌توانید یکی بسازید.
              </CardDescription>
            )}
          </CardHeader>
          <CardContent>
            <PasswordForm user={user} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
