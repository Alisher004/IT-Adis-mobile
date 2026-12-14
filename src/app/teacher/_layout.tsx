import { NativeTabs } from "expo-router/native-tabs";

export default function TeacherLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Башкы</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="courses/index">
        <NativeTabs.Trigger.Label>Курстар</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="submissions/index">
        <NativeTabs.Trigger.Label>Тапшырма</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="notifications/index">
        <NativeTabs.Trigger.Label>Билдирүү</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
