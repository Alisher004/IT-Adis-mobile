import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import {
  verifyCertificate,
  type CertificateVerification,
} from "@/features/certificates/certificate.service";

export default function CertificateVerifyScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const isDark = useColorScheme() === "dark";
  const [loading, setLoading] = useState(true);
  const [certificate, setCertificate] =
    useState<CertificateVerification | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    verifyCertificate(code)
      .then(setCertificate)
      .catch((verifyError) =>
        setError(
          verifyError instanceof Error
            ? verifyError.message
            : "Текшерүү катасы",
        ),
      )
      .finally(() => setLoading(false));
  }, [code]);

  return (
    <AppScreen>
      {loading ? (
        <ActivityIndicator size="large" color="#2563EB" />
      ) : error ? (
        <AppCard>
          <Text style={styles.error}>{error}</Text>
        </AppCard>
      ) : !certificate ? (
        <AppCard>
          <Text
            style={[styles.title, { color: isDark ? "#F8FAFC" : "#0F172A" }]}
          >
            Сертификат табылган жок
          </Text>
        </AppCard>
      ) : (
        <AppCard>
          <Text
            style={[
              styles.status,
              certificate.valid ? styles.valid : styles.revoked,
            ]}
          >
            {certificate.valid
              ? "Сертификат чыныгы"
              : "Сертификат жарактан чыгарылган"}
          </Text>
          <Text
            style={[styles.title, { color: isDark ? "#F8FAFC" : "#0F172A" }]}
          >
            {certificate.student_name}
          </Text>
          <Text
            style={[styles.course, { color: isDark ? "#94A3B8" : "#64748B" }]}
          >
            {certificate.course_title}
          </Text>
          <Text
            style={[styles.detail, { color: isDark ? "#CBD5E1" : "#475569" }]}
          >
            Номер: {certificate.certificate_number}
          </Text>
          <Text
            style={[styles.detail, { color: isDark ? "#CBD5E1" : "#475569" }]}
          >
            Берилген дата:{" "}
            {new Date(certificate.issued_at).toLocaleDateString()}
          </Text>
        </AppCard>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: {
    marginTop: 10,
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },
  course: { marginTop: 8, fontSize: 16, textAlign: "center" },
  detail: { marginTop: 8, textAlign: "center" },
  status: { fontSize: 14, fontWeight: "900", textAlign: "center" },
  valid: { color: "#16A34A" },
  revoked: { color: "#DC2626" },
  error: { color: "#DC2626", textAlign: "center" },
});
