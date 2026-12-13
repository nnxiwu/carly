import { ActivityIndicator, Button, FlatList, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/auth/auth-context";
import { useMaintenanceItems } from "@/api/use-maintenance-items";
import {
  getDueDate,
  getLastDone,
  getStatus,
  type MaintenanceItem,
  toDateString,
} from "@carly/domain";

export default function HomeScreen() {
  const { signOut } = useAuth();
  const { data, isPending, error, refetch, isRefetching } =
    useMaintenanceItems();
  const today = toDateString(new Date());

  if (isPending) {
    return <ActivityIndicator></ActivityIndicator>;
  }

  if (error) {
    return (
      <SafeAreaView>
        <Text>Couldn't load your items.</Text>
        <Button title="Try again" onPress={() => refetch()}></Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ItemRow item={item} today={today} />}
        onRefresh={refetch}
        refreshing={isRefetching}
      />
      <Button title="Sign out" onPress={() => signOut()} />
    </SafeAreaView>
  );
}

function ItemRow({ item, today }: { item: MaintenanceItem; today: string }) {
  const status = getStatus(item, today);
  const dueDate = getDueDate(item);
  const lastDone = getLastDone(item);

  return (
    <View style={{ marginBottom: 16 }}>
      <Text>{item.name}</Text>
      {status && <Text>Status: {status}</Text>}
      {dueDate && <Text>Due date: {dueDate}</Text>}
      <Text>Last done: {lastDone ?? "Never"}</Text>
    </View>
  );
}
