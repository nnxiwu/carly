import {
  ActivityIndicator,
  Button,
  FlatList,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/auth/auth-context";
import { useMaintenanceItems } from "@/api/use-maintenance-items";
import {
  getDueDate,
  getLastDone,
  getStatus,
  type MaintenanceItem,
  type ServiceRecord,
  toDateString,
} from "@carly/domain";
import { useLogService } from "@/api/use-log-service";
import { useState } from "react";
import { useDeleteServiceRecord } from "@/api/use-delete-service-record";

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
        keyExtractor={(maintenanceItem) => maintenanceItem.id}
        renderItem={({ item }) => (
          <MaintenanceItemRow maintenanceItem={item} today={today} />
        )}
        onRefresh={refetch}
        refreshing={isRefetching}
      />
      <Button title="Sign out" onPress={() => signOut()} />
    </SafeAreaView>
  );
}

function MaintenanceItemRow({
  maintenanceItem,
  today,
}: {
  maintenanceItem: MaintenanceItem;
  today: string;
}) {
  const status = getStatus(maintenanceItem, today);
  const dueDate = getDueDate(maintenanceItem);
  const lastDone = getLastDone(maintenanceItem);

  const logService = useLogService();
  const [isFormOpen, setIsFormOpen] = useState(false);

  function handleDoneToday() {
    logService.mutate({ maintenanceItemId: maintenanceItem.id, date: today });
  }

  let action;
  if (maintenanceItem.interval.type === "none") {
    action = (
      <Button
        title="Done today"
        disabled={logService.isPending}
        onPress={handleDoneToday}
      />
    );
  } else if (isFormOpen) {
    action = (
      <LogServiceForm
        maintenanceItemId={maintenanceItem.id}
        today={today}
        onClose={() => setIsFormOpen(false)}
      />
    );
  } else {
    action = <Button title="Log service" onPress={() => setIsFormOpen(true)} />;
  }

  return (
    <View style={{ marginBottom: 16 }}>
      <Text>{maintenanceItem.name}</Text>
      {status && <Text>Status: {status}</Text>}
      {dueDate && <Text>Due date: {dueDate}</Text>}
      <Text>Last done: {lastDone ?? "Never"}</Text>
      {action}
      {logService.error && (
        <Text>There has been an error. Please try again</Text>
      )}
      {maintenanceItem.history.map((serviceRecord) => (
        <ServiceRecordRow
          key={serviceRecord.id}
          serviceRecord={serviceRecord}
        />
      ))}
    </View>
  );
}

function LogServiceForm({
  maintenanceItemId,
  today,
  onClose,
}: {
  maintenanceItemId: string;
  today: string;
  onClose: () => void;
}) {
  const logService = useLogService();
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  function handleSave() {
    if (date > today) {
      setFormError("The date can't be in the future");
      return;
    }
    setFormError(null);
    logService.mutate(
      { maintenanceItemId, date, notes: notes || undefined },
      { onSuccess: onClose },
    );
  }

  return (
    <View>
      <TextInput
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <TextInput value={notes} onChangeText={setNotes} placeholder="Notes" />
      <Button
        title="Save"
        disabled={logService.isPending}
        onPress={handleSave}
      />
      <Button
        title="Cancel"
        disabled={logService.isPending}
        onPress={onClose}
      />
      {formError && <Text>{formError}</Text>}
      {logService.error && (
        <Text>There has been an error. Please try again</Text>
      )}
    </View>
  );
}

function ServiceRecordRow({ serviceRecord }: { serviceRecord: ServiceRecord }) {
  const deleteServiceRecord = useDeleteServiceRecord();

  function handleDelete() {
    deleteServiceRecord.mutate({ serviceRecordId: serviceRecord.id });
  }

  return (
    <View>
      <Text>{serviceRecord.date}</Text>
      {serviceRecord.notes ? <Text>{serviceRecord.notes}</Text> : null}
      <Button
        title="Delete"
        onPress={handleDelete}
        disabled={deleteServiceRecord.isPending}
      />
      {deleteServiceRecord.error && (
        <Text>Couldn't delete this record. Please try again.</Text>
      )}
    </View>
  );
}
