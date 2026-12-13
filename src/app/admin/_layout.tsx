import { NativeTabs } from "expo-router/native-tabs";

export default function AdminLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Аналитика</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="courses/index">
        <NativeTabs.Trigger.Label>Курстар</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="news/index">
        <NativeTabs.Trigger.Label>Жаңылык</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="users/index">
        <NativeTabs.Trigger.Label>Колдонуучу</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="payments/index">
        <NativeTabs.Trigger.Label>Төлөм</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
