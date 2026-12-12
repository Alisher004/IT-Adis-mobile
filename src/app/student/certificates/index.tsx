import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useAuth } from "@/features/authentication/AuthProvider";
import {
  downloadCertificatePdf,
  getMyCertificates,
} from "@/features/certificates/certificate.service";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";

interface StudentCertificate {
  id: string;
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  status: "active" | "revoked";
  courses?: { title: string };
}

export default function StudentCertificatesScreen() {
  const { profile } = useAuth();
  const isDark = useColorScheme() === "dark";
  const [certificates, setCertificates] = useState<StudentCertificate[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    getMyCertificates(profile.id)
      .then(setCertificates)
      .catch(() => setCertificates([]))
      .finally(() => setLoading(false));
  }, [profile?.id]);

  return (
    <RoleGuard allowedRoles={["student"]}>
      <AppScreen>
        <DashboardHeader
          title="Сертификаттар"
          subtitle="Аягындаган курстар боюнча электрондук сертификаттар"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : certificates.length === 0 ? (
          <AppCard>
            <Text
              style={[styles.empty, { color: isDark ? "#94A3B8" : "#64748B" }]}
            >
              Сертификаттар азырынча жок.
            </Text>
          </AppCard>
        ) : (
          certificates.map((certificate) => (
            <AppCard key={certificate.id}>
              <Text
                style={[
                  styles.title,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {certificate.courses?.title ?? "Курс"}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                Номер: {certificate.certificate_number}
              </Text>
              <Text
                style={[
                  styles.detail,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                Статус: {certificate.status}
              </Text>
              <View style={styles.actions}>
                <View style={styles.qrWrap}>
                  <QRCode
                    value={`itadis://verify/${certificate.verification_code}`}
                    size={110}
                  />
                </View>
                <Pressable
                  style={styles.actionButton}
                  onPress={() =>
                    void downloadCertificatePdf({
                      studentName:
                        `${profile?.first_name ?? ""} ${
                          profile?.last_name ?? ""
                        }`.trim() || "Студент",
                      courseTitle: certificate.courses?.title ?? "Курс",
                      certificateNumber: certificate.certificate_number,
                      verificationCode: certificate.verification_code,
                      issuedAt: certificate.issued_at,
                    })
                  }
                >
                  <Text style={styles.actionText}>PDF жүктөө</Text>
                </Pressable>
              </View>
            </AppCard>
          ))
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  empty: { textAlign: "center", paddingVertical: 24 },
  title: { fontSize: 18, fontWeight: "900" },
  detail: { marginTop: 6 },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  qrWrap: { alignItems: "center", marginVertical: 16 },
  actionButton: {
    height: 46,
    backgroundColor: "#2563EB",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  actionText: { color: "#FFFFFF", fontWeight: "800" },
});
