# Курстар жана каталог модулу

## Схема

- `profiles`: Supabase Auth колдонуучусунун `id`, аты-жөнү, `avatar_url`, `role` (`student | teacher | admin`) жана `is_active` абалы.
- `courses`: `title`, уникалдуу `slug`, `description`, `short_description`, `category`, `price`, `duration_months`, `level`, `status` (`draft | active | archived`), `teacher_id → profiles.id`, `created_at`.
- `course_modules`: курска тиешелүү иреттелген бөлүмдөр.
- `lessons`: `course_id`, `module_id`, `title`, `description`, `youtube_url`, `duration_minutes`, `sort_order`, `created_at`; `sort_order` — тартип талаасы (`order` API аталышы). Эски видео шилтемелери үчүн `video_url` сакталат.

## Суроолор

- Каталог: `courses.select(...teacher...).eq('status','active')`; издөө `title.ilike`, фильтрлер `category.eq`, `price.lte`.
- Курс деталдары: активдүү курс, бекитилген мугалим жана `get_course_lesson_titles` RPC аркылуу алынган сабак аталыштары/тартиби. RPC видео шилтемелерин же сабактын толук материалдарын кайтарбайт.
- Админ: курс баарын уншуп, insert/update жасайт; мугалимдер `profiles.role = 'teacher'` жана `is_active = true` боюнча тандалат.

## RBAC

- Студент жана конок: `active` курстун сабак аталыштарын гана окуйт. Толук маалымат жана `youtube_url` enrollment `active` же `completed` болгондо гана түз API аркылуу ачылат.
- Мугалим: өзү окуткан курстардын сабактарын гана түзөтөт, өчүрөт жана иреттейт; бөтөн курстардын материалдарына кире албайт.
- Админ: бардык курстардын сабактарын жана бөлүмдөрүн башкарат.
- `supabase/migrations/202612210002_course_lessons_video_access.sql` бул укуктарды жана коопсуз RPC endpoint'терди RLS менен бекитет. UIдагы `RoleGuard` кошумча тосмо болуп саналат, бирок API коопсуздугу RLSке таянат.
- `is_free` белгиси студентке enrollment жок кезде сабактын деталдарын ачпайт.

## Сабак видеосу

- Сабак барагы видеонун ID'син `youtube.com` же `youtu.be` шилтемесинен чыгарып, `https://www.youtube.com/embed/{id}?rel=0&modestbranding=1` форматына айлантат.
- Native колдонмодо `react-native-webview`, web колдонмодо iframe колдонулат; экөө тең 16:9 өлчөмүн сактайт.
- `get_course_lesson_titles` RPC аталыштарды гана чыгарат. Чектелбеген enrollment үчүн сабактын түз `SELECT` сурамдары RLS тарабынан бош кайтарылат.
