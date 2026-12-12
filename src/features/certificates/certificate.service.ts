import { supabase } from "@/lib/supabase";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

export interface StudentCertificate {
  id: string;
  certificate_number: string;
  verification_code: string;
  status: "active" | "revoked";
  issued_at: string;
  certificate_url: string;
  courses?: { title: string };
}

export interface CertificateVerification {
  valid: boolean;
  status: "active" | "revoked";
  certificate_number: string;
  issued_at: string;
  student_name: string;
  course_title: string;
}

export async function verifyCertificate(
  code: string,
): Promise<CertificateVerification | null> {
  const { data, error } = await supabase.rpc("verify_certificate", {
    p_verification_code: code,
  });

  if (error) throw error;
  return data as CertificateVerification | null;
}

export async function getMyCertificates(
  studentId: string,
): Promise<StudentCertificate[]> {
  const { data, error } = await supabase
    .from("certificates")
    .select("*, courses(title)")
    .eq("student_id", studentId)
    .order("issued_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as StudentCertificate[];
}

export async function downloadCertificatePdf(options: {
  studentName: string;
  courseTitle: string;
  certificateNumber: string;
  verificationCode: string;
  issuedAt: string;
}): Promise<void> {
  const verificationUrl = `itadis://verify/${options.verificationCode}`;
  const html = `
    <html>
      <body style="font-family: Arial, sans-serif; padding: 48px; color: #0F172A;">
        <section style="border: 8px solid #2563EB; min-height: 650px; padding: 80px 48px; text-align: center; box-sizing: border-box;">
          <h1 style="font-size: 18px; letter-spacing: 3px; color: #2563EB;">IT-ADIS</h1>
          <h2 style="margin-top: 70px; font-size: 44px;">Сертификат</h2>
          <p style="font-size: 18px; margin-top: 40px;">төмөнкү жаранга берилет</p>
          <h3 style="font-size: 34px; margin: 18px 0;">${options.studentName}</h3>
          <p style="font-size: 18px;">${options.courseTitle} курсун ийгиликтүү аяктагандыгы үчүн</p>
          <p style="margin-top: 60px;"><strong>Берилген дата:</strong> ${new Date(
            options.issuedAt,
          ).toLocaleDateString()}</p>
          <p><strong>Сертификат номери:</strong> ${options.certificateNumber}</p>
          <p style="font-size: 12px; margin-top: 40px;">Текшерүү коду: ${
            options.verificationCode
          }</p>
          <p style="font-size: 12px;">Текшерүү шилтемеси: ${verificationUrl}</p>
        </section>
      </body>
    </html>
  `;

  const file = await Print.printToFileAsync({ html, base64: false });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "application/pdf",
      dialogTitle: "Сертификатты жүктөө",
    });
  }
}
