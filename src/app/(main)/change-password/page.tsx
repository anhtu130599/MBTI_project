import { redirect } from 'next/navigation';
import { ROUTES } from '@/shared/constants';

export default function ChangePasswordRedirectPage() {
  redirect(ROUTES.SETTINGS_CHANGE_PASSWORD);
}
