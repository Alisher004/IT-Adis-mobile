import { Redirect } from 'expo-router';

import { useAuth } from '../../auth/AuthProvider';
import { Screen } from '../../components';

/** Башкы бет: вкладка калды, мазмуну тазаланган. Ата-эне өз кабинетине барат. */
export default function HomeScreen() {
  const { profile } = useAuth();
  if (profile?.role === 'parent') return <Redirect href="/children" />;
  return <Screen>{null}</Screen>;
}
