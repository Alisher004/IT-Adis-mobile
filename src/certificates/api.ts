import { supabase } from '../lib/supabase';
import type { Certificate, CertificateProgress, IssueResult } from './types';

// Сертификатты сервер гана түзөт (issue_certificate): клиент жарамдуулукту өзү чечпейт.
export async function myCertificates(): Promise<Certificate[]> {
  const { data, error } = await supabase
    .from('certificates')
    .select('id, student_name, course_title, variant, score, issued_at')
    .order('issued_at', { ascending: false });
  if (error) throw error;
  return data as Certificate[];
}

export async function certificateProgress(): Promise<CertificateProgress[]> {
  const { data, error } = await supabase.rpc('certificate_progress');
  if (error) throw error;
  return data as CertificateProgress[];
}

export async function issueCertificate(courseId: string): Promise<IssueResult> {
  const { data, error } = await supabase.rpc('issue_certificate', { p_course: courseId });
  if (error) throw error;
  return (data as IssueResult[])[0];
}

export type Rules = { min_attendance: number; min_score: number; min_homework_percent: number; red_min_score: number; red_requires_all_homework: boolean };

export async function certificateRules(): Promise<Rules> {
  const { data, error } = await supabase.rpc('certificate_rules');
  if (error) throw error;
  return (data as Rules[])[0];
}
