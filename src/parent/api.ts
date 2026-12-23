import { supabase } from '../lib/supabase';
import type { AcademyRow, Achievement, Child, ChildAssignment, LinkResult, ParentCode } from './types';
import { isLinkStatus } from './validation';

// Бардык уруксаттар серверде (RLS + security definer функциялар): клиент башка баланы сурап алса да бош жооп келет.

export async function linkChild(code: string): Promise<LinkResult> {
  const { data, error } = await supabase.rpc('link_child', { p_code: code });
  if (error) throw error;
  const row = (data as LinkResult[])[0];
  if (!row || !isLinkStatus(row.status)) throw new Error('Күтүлбөгөн жооп');
  return row;
}

export async function myChildren(): Promise<Child[]> {
  const { data, error } = await supabase.rpc('my_children');
  if (error) throw error;
  return data as Child[];
}

export async function childAssignments(studentId: string): Promise<ChildAssignment[]> {
  const { data, error } = await supabase.rpc('child_assignments', { p_student: studentId });
  if (error) throw error;
  return data as ChildAssignment[];
}

export async function childAchievements(studentId: string): Promise<Achievement[]> {
  const { data, error } = await supabase.rpc('child_achievements', { p_student: studentId });
  if (error) throw error;
  return data as Achievement[];
}

export async function unlinkChild(studentId: string): Promise<void> {
  const { error } = await supabase.from('parent_children').delete().eq('student_id', studentId);
  if (error) throw error;
}

export async function createParentCode(): Promise<ParentCode> {
  const { data, error } = await supabase.rpc('create_parent_code');
  if (error) throw error;
  return (data as ParentCode[])[0];
}

export async function academyInfo(): Promise<AcademyRow[]> {
  const { data, error } = await supabase.from('academy_info').select('key, value_ky, value_ru');
  if (error) throw error;
  return data as AcademyRow[];
}
