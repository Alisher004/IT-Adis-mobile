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
  back: 'arrow-back',
  moon: 'moon-outline',
  sun: 'sunny-outline',
  uploadFile: 'document-attach-outline',
  image: 'image-outline',
  send: 'paper-plane-outline',
  homework: 'school-outline',
  logout: 'log-out-outline',
  open: 'open-outline',
  pencil: 'pencil-outline',
  globe: 'globe-outline',
  contrast: 'contrast',
  key: 'key-outline',
  chevron: 'chevron-forward',
  person: 'person-outline',
  star: 'star',
  starOutline: 'star-outline',
  trophy: 'trophy',
  chat: 'chatbubble-ellipses-outline',
  shield: 'shield-checkmark-outline',
  qr: 'qr-code-outline',
  people: 'people-outline',
  info: 'information-circle-outline',
  check: 'checkmark-circle',
  ribbon: 'ribbon',
  lock: 'lock-closed-outline',
  school: 'business-outline',
  copy: 'copy-outline',
  play: 'play',
  quiz: 'help-circle-outline',
  video: 'videocam-outline',
  list2: 'reader-outline',
  courses: 'book-outline',
} as const;

export type IconName = keyof typeof glyphs;

type Props = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 24, color }: Props) {
  const { colors } = useTheme();
  return <Ionicons name={glyphs[name]} size={size} color={color ?? colors.text} />;
}
