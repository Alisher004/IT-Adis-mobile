export type CertificateVariant = 'red' | 'blue';
export type Certificate = {
  id: string;
  student_name: string;
  course_title: string;
  variant: CertificateVariant;
  score: number;
  issued_at: string;
};
export type ReasonCode = 'no_results' | 'attendance' | 'score' | 'homework';
export type CertificateProgress = {
  course_id: string;
  course_title: string;
  has_result: boolean;
  attendance: number;
  final_score: number;
  hw_accepted: number;
  hw_required: number;
  eligible_variant: CertificateVariant | null;
  reasons: ReasonCode[];
  certificate_id: string | null;
};
export type IssueResult = { status: 'issued' | 'exists' | 'not_eligible'; certificate_id: string | null; reasons: ReasonCode[] };
