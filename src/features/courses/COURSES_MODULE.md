# Курстар жана каталог модулу

## Схема

- `profiles`: Supabase Auth колдонуучусунун `id`, аты-жөнү, `avatar_url`, `role` (`student | teacher | admin`) жана `is_active` абалы.
- `courses`: `title`, уникалдуу `slug`, `description`, `short_description`, `category`, `price`, `duration_months`, `level`, `status` (`draft | active | archived`), `teacher_id → profiles.id`, `created_at`.
- `course_modules`: курска тиешелүү иреттелген бөлүмдөр.
- `lessons`: `course_id`, `module_id`, `title`, `description`, `duration_minutes`, `sort_order`; окуу материалдары `lesson_materials` таблицасында.

## Суроолор

- Каталог: `courses.select(...teacher...).eq('status','active')`; издөө `title.ilike`, фильтрлер `category.eq`, `price.lte`.
- Курс деталдары: активдүү курс жана бекитилген мугалимдин ачык маалыматы, сабактардын кыска тизмеси; `lessons.content` каталог сурамына кирбейт.
- Админ: курс баарын уншуп, insert/update жасайт; мугалимдер `profiles.role = 'teacher'` жана `is_active = true` боюнча тандалат.

## RBAC

- Студент жана конок: `active` курс жана анын сабак аталыштарын окуйт.
- Мугалим: өзүнө бекитилген, анын ичинде архивдеги курстарды окуйт; курс, баа жана статус өзгөртүү укугу жок.
- Админ: курс түзөт, түзөтөт, архивдейт/кайра активдештирет, мугалим бекитет; сабактарды жана бөлүмдөрдү башкарат.
- `supabase/migrations/202612140001_courses_catalog_rbac.sql` бул укуктарды RLS менен бекитет. UIдагы `RoleGuard` кошумча тосмо болуп саналат, бирок API коопсуздугу RLSке таянат.
