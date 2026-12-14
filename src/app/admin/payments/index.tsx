import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";

import { AppCard } from "@/components/layout/AppCard";
import { AppScreen } from "@/components/layout/AppScreen";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { DashboardHeader } from "@/features/dashboard/components/DashboardHeader";
import { supabase } from "@/lib/supabase";

interface PaymentRow {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export default function AdminPaymentsScreen() {
  const isDark = useColorScheme() === "dark";
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPayments() {
      const { data } = await supabase
        .from("payments")
        .select("id,amount,currency,status,paid_at,created_at")
        .order("created_at", { ascending: false });
      setPayments((data ?? []) as PaymentRow[]);
      setLoading(false);
    }

    void loadPayments();
  }, []);

  const total = payments
    .filter((payment) => payment.status === "completed")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  return (
    <RoleGuard allowedRoles={["admin"]}>
      <AppScreen>
        <DashboardHeader
          title="Төлөмдөр"
          subtitle="Төлөм статистикасы жана транзакциялар"
        />
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#2563EB" />
          </View>
        ) : (
          <>
            <AppCard>
              <Text
                style={[
                  styles.label,
                  { color: isDark ? "#94A3B8" : "#64748B" },
                ]}
              >
                Жалпы киреше
              </Text>
              <Text
                style={[
                  styles.total,
                  { color: isDark ? "#F8FAFC" : "#0F172A" },
                ]}
              >
                {total.toLocaleString()} сом
              </Text>
            </AppCard>
            {payments.length === 0 ? (
              <AppCard>
                <Text
                  style={[
                    styles.empty,
                    { color: isDark ? "#94A3B8" : "#64748B" },
                  ]}
                >
                  Төлөмдөр жок.
                </Text>
              </AppCard>
            ) : (
              payments.map((payment) => (
                <AppCard key={payment.id}>
                  <Text
                    style={[
                      styles.amount,
                      { color: isDark ? "#F8FAFC" : "#0F172A" },
                    ]}
                  >
                    {Number(payment.amount).toLocaleString()} {payment.currency}
                  </Text>
                  <Text
                    style={[
                      styles.detail,
                      { color: isDark ? "#94A3B8" : "#64748B" },
                    ]}
                  >
                    {payment.status}
                  </Text>
                </AppCard>
              ))
            )}
          </>
        )}
      </AppScreen>
    </RoleGuard>
  );
}

const styles = StyleSheet.create({
  loading: { height: 220, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, fontWeight: "700" },
  total: { marginTop: 6, fontSize: 30, fontWeight: "900" },
  empty: { textAlign: "center", paddingVertical: 24 },
  amount: { fontSize: 18, fontWeight: "900" },
  detail: { marginTop: 6 },
});
