/** Дизайн системасынын жалгыз булагы. Компоненттерде түс/өлчөм кол менен жазылбайт. */
/** ITadis логотибинен алынган түстөр. */
export const brand = { blue: '#0D0CD3', green: '#44EA0D', white: '#FFFFFF' } as const;

/** Көк → жашыл. Үстүндөгү ак текст окулушу үчүн жашылы күңүрттөтүлгөн. */
const gradient: readonly [string, string] = [brand.blue, '#14761C'];

<<<<<<< HEAD
export type StatusKey = 'assigned' | 'submitted' | 'reviewing' | 'accepted' | 'returned';
export type StatusPalette = Record<StatusKey, { bg: string; fg: string }>;

const lightStatus: StatusPalette = {
  assigned: { bg: '#E4E8FB', fg: '#1F2A8A' },
  submitted: { bg: '#DDEBFF', fg: '#0B3F8F' },
  reviewing: { bg: '#FCE7C2', fg: '#6B3A00' },
  accepted: { bg: '#CFF5C8', fg: '#0D5A12' },
  returned: { bg: '#FAD9D6', fg: '#8A1710' },
};
const darkStatus: StatusPalette = {
  assigned: { bg: '#232850', fg: '#C7CCFF' },
  submitted: { bg: '#14315F', fg: '#BBD6FF' },
  reviewing: { bg: '#4A3200', fg: '#FFD58A' },
  accepted: { bg: '#0F3D14', fg: '#9DF29A' },
  returned: { bg: '#4A1511', fg: '#FFB4AC' },
};

=======
>>>>>>> ebfc35b (kfh)
export const lightColors = {
  background: '#F4F6FC',
  surface: '#FFFFFF',
  surfaceAlt: '#E8EBF7',
  text: '#10132A',
  textMuted: '#505673',
  border: '#D9DDF0',
  borderStrong: '#767D9E',
  primary: brand.blue as string,
  onPrimary: '#FFFFFF',
  danger: '#B3261E',
  onDanger: '#FFFFFF',
  overlay: 'rgba(8, 10, 30, 0.5)',
  gradient,
  onGradient: '#FFFFFF',
  glow: 'rgba(13, 12, 211, 0.10)',
<<<<<<< HEAD
  status: lightStatus,
=======
>>>>>>> ebfc35b (kfh)
};

export type Colors = typeof lightColors;

export const darkColors: Colors = {
  background: '#070918',
  surface: '#12152B',
  surfaceAlt: '#1C2040',
  text: '#F0F2FF',
  textMuted: '#A6ACCB',
  border: '#272C52',
  borderStrong: '#6D74A0',
  primary: brand.green,
  onPrimary: '#062100',
  danger: '#FF8A80',
  onDanger: '#2C0806',
  overlay: 'rgba(0, 0, 0, 0.7)',
  gradient,
  onGradient: '#FFFFFF',
  glow: 'rgba(13, 12, 211, 0.38)',
<<<<<<< HEAD
  status: darkStatus,
=======
>>>>>>> ebfc35b (kfh)
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 16, lg: 24, full: 999 } as const;

/** Системалык шрифт: кыргыздын Ң, Ө, Ү тамгалары бардык платформада бар. */
export const typography = {
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 18, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
} as const;

export type TextVariant = keyof typeof typography;

/** Басыла турган элементтин эң кичине бийиктиги. */
export const touchTarget = 44;
