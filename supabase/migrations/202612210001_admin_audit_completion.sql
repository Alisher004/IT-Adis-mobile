-- Complete the admin audit trail for account creation and academic records.
drop trigger if exists audit_profiles_admin on public.profiles;
create trigger audit_profiles_admin after insert or update or delete on public.profiles
for each row execute function public.capture_admin_audit_log();

drop trigger if exists audit_grades_admin on public.grades;
create trigger audit_grades_admin after insert or update or delete on public.grades
for each row execute function public.capture_admin_audit_log();

drop trigger if exists audit_certificates_admin on public.certificates;
create trigger audit_certificates_admin after insert or update or delete on public.certificates
for each row execute function public.capture_admin_audit_log();
