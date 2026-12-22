import Ionicons from '@expo/vector-icons/Ionicons';

import { useTheme } from '../theme/ThemeProvider';

/** Иконкалар маанисине жараша аталат. Китепкананы алмаштыруу үчүн ушул файл гана өзгөрөт. */
const glyphs = {
  home: 'home-outline',
  list: 'list-outline',
  settings: 'settings-outline',
  add: 'add',
  close: 'close',
  trash: 'trash-outline',
  search: 'search-outline',
  empty: 'file-tray-outline',
  refresh: 'refresh',
  item: 'document-text-outline',
<<<<<<< HEAD
  back: 'arrow-back',
  moon: 'moon-outline',
  sun: 'sunny-outline',
  uploadFile: 'document-attach-outline',
  image: 'image-outline',
  send: 'paper-plane-outline',
  homework: 'school-outline',
  logout: 'log-out-outline',
  open: 'open-outline',
=======
>>>>>>> ebfc35b (kfh)
} as const;

export type IconName = keyof typeof glyphs;

type Props = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 24, color }: Props) {
  const { colors } = useTheme();
  return <Ionicons name={glyphs[name]} size={size} color={color ?? colors.text} />;
}
