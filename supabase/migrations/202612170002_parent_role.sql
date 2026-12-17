-- Add parent to the app role enum. This is kept in its own migration so the
-- new enum label is committed before a later migration uses it.
alter type public.app_role add value if not exists 'parent';
