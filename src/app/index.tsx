import React, { useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import {
  addItem,
  deleteItem,
  ItemStatus,
  LostFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../services/itemService";

type FilterOption = "All" | ItemStatus;

export default function HomeScreen() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [filter, setFilter] = useState<FilterOption>("All");
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [contact, setContact] = useState<string>("");
  const [status, setStatus] = useState<ItemStatus>("lost");
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Listen for real-time Firebase updates
  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener Error", error);

        Alert.alert(
          "Connection Error",
          "Could not sync with Firebase"
        );

        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filter items
  const filteredItems = useMemo(() => {
    if (filter === "All") return items;

    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  // Calculate statistics
  const lostCount = items.filter(
    (i) => i.status === "lost"
  ).length;

  const foundCount = items.filter(
    (i) => i.status === "found"
  ).length;

  // Open creation modal
  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("lost");
    setModalVisible(true);
  };

  // Open editing modal
  const openEditModal = (item: LostFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  // Save or update an item
  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert(
        "Missing Fields",
        "Please fill in all fields before saving."
      );

      return;
    }

    try {
      setSubmitting(true);

      if (editingId) {
        await updateItem(editingId, {
          title,
          location,
          contact,
          status,
        });
      } else {
        await addItem({
          title,
          location,
          contact,
          status,
        });
      }

      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);

      Alert.alert(
        "Error",
        "Failed to save item to Firebase"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle item status
  const handleToggleStatus = async (item: LostFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);

      Alert.alert(
        "Error",
        "Could not update status."
      );
    }
  };

  // Delete an item
  const handleDelete = (item: LostFoundItem) => {
    Alert.alert(
      "Delete Notice",
      `Are you sure you want to delete "${item.title}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error:", error);

              Alert.alert(
                "Error",
                "Could not delete item."
              );
            }
          },
        },
      ]
    );
  };

  // Render each item in the FlatList
  const renderItem = ({ item }: { item: LostFoundItem }) => {
    const isLost = item.status === "lost";

    return (
      <View style={styles.itemCard}>

        {/* Item title and status */}
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle}>
            {item.title}
          </Text>

          <View
            style={[
              styles.statusBadge,
              isLost
                ? styles.lostBadge
                : styles.foundBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: isLost ? "#DC2626" : "#16A34A",
                },
              ]}
            >
              {isLost ? "Lost" : "Found"}
            </Text>
          </View>
        </View>

        {/* Location */}
        <View style={styles.infoRow}>
          <Ionicons
            name="location-outline"
            size={19}
            color="#64748B"
          />

          <Text style={styles.infoText}>
            {item.location}
          </Text>
        </View>

        {/* Contact number */}
        <View style={styles.infoRow}>
          <Ionicons
            name="call-outline"
            size={19}
            color="#64748B"
          />

          <Text style={styles.infoText}>
            {item.contact}
          </Text>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>

          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => handleToggleStatus(item)}
          >
            <Ionicons
              name={isLost ? "checkmark-circle-outline" : "help-circle-outline"}
              size={18}
              color="#2563EB"
            />

            <Text style={styles.toggleText}>
              {isLost ? "Mark as Found" : "Mark as Lost"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => openEditModal(item)}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color="#64748B"
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handleDelete(item)}
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color="#DC2626"
            />
          </TouchableOpacity>

        </View>
      </View>
    );
  };

  // Main screen
  return (
    <SafeAreaView style={styles.container}>

      {/* Fixed dashboard header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.heading}>
            Campus Lost & Found
          </Text>

          <Text style={styles.subtitle}>
            Live Cloud Sync via Firebase
          </Text>
        </View>

        <TouchableOpacity
          style={styles.postButton}
          onPress={openCreateModal}
        >
          <Ionicons
            name="add"
            size={22}
            color="#FFFFFF"
          />

          <Text style={styles.postButtonText}>
            Post
          </Text>
        </TouchableOpacity>
      </View>

      {/* Fixed summary statistics */}
      <View style={styles.statsContainer}>



        <View style={[styles.statCard, styles.lostStat]}>


          <Text
            style={[
              styles.statNumber,
              { color: "#DC2626" },
            ]}
          >
            {lostCount}
          </Text>

          <Text style={styles.statLabel}>
            Lost Items
          </Text>
        </View>

        <View style={[styles.statCard, styles.foundStat]}>


          <Text
            style={[
              styles.statNumber,
              { color: "#16A34A" },
            ]}
          >
            {foundCount}
          </Text>

          <Text style={styles.statLabel}>
            Found Items
          </Text>
        </View>

      </View>

      {/* Fixed filter tabs */}
      <View style={styles.filterContainer}>
        {(["All", "lost", "found"] as FilterOption[]).map(
          (option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.filterButton,
                filter === option && styles.activeFilter,
              ]}
              onPress={() => setFilter(option)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === option &&
                    styles.activeFilterText,
                ]}
              >
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {/* Scrollable item list */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="large"
            color="#2563EB"
          />

          <Text style={styles.loadingText}>
            Loading notices...
          </Text>
        </View>
      ) : (
        <FlatList
          style={styles.list}
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="cloud-done-outline"
                size={46}
                color="#CBD5E1"
              />

              <Text style={styles.emptyTitle}>
                No items posted yet
              </Text>

              <Text style={styles.emptyText}>
                Tap "+ Post" to add the first notice to Firebase.
              </Text>
            </View>
          }
        />
      )}

      {/* Create/Edit modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          if (!submitting) setModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={
            Platform.OS === "ios" ? "padding" : "height"
          }
        >
          <View style={styles.modalContent}>


            {/* Modal heading */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId
                  ? "Edit Notice"
                  : "Post New Notice"}
              </Text>

              <TouchableOpacity
                disabled={submitting}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={26}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            {/* Status selection */}
            <Text style={styles.inputLabel}>
              Status
            </Text>

            <View style={styles.statusSelector}>
              {(["lost", "found"] as ItemStatus[]).map(
                (option) => (
                  <TouchableOpacity
                    key={option}
                    disabled={submitting}
                    style={[
                      styles.statusOption,
                      status === option &&
                        (option === "lost" ? styles.selectedLost : styles.selectedFound),
                    ]}
                    onPress={() => setStatus(option)}
                  >
                    <Text
                      style={[
                        styles.statusOptionText,
                        status === option &&
                          styles.selectedStatusText,
                      ]}
                    >
                      {option.charAt(0).toUpperCase() + option.slice(1)}
                    </Text>
                  </TouchableOpacity>
                )
              )}
            </View>

            {/* Item title input */}
            <Text style={styles.inputLabel}>
              Item Name
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter item title"
              value={title}
              onChangeText={setTitle}
              editable={!submitting}
            />

            {/* Location input */}
            <Text style={styles.inputLabel}>
              Location
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter location"
              value={location}
              onChangeText={setLocation}
              editable={!submitting}
            />

            {/* Contact input */}
            <Text style={styles.inputLabel}>
              Contact Number
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Enter contact number"
              value={contact}
              onChangeText={setContact}
              keyboardType="phone-pad"
              editable={!submitting}
            />

            {/* Save button */}
            <TouchableOpacity
              style={[
                styles.saveButton,
                submitting && { opacity: 0.6 },
              ]}
              onPress={handleSave}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>
                  {editingId
                    ? "Update Notice"
                    : "Publish to Cloud"}
                </Text>
              )}
            </TouchableOpacity>

          </View>
        </KeyboardAvoidingView>
      </Modal>

    </SafeAreaView>
  );
}

// StyleSheet
const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: "#F5F7F9",
  },

  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 12,
  },

  headerContent: {
    flex: 1,
  },

  heading: {
    fontSize: 18, fontWeight: "bold", color: "#0F172A",
  },

  subtitle: {
    fontSize: 10, color: "#64748B", marginTop: 4,
  },

  postButton: {
    flexDirection: "row", alignItems: "center", backgroundColor: "#2563EB", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12,
  },

  postButtonText: {
    color: "#FFFFFF", fontWeight: "600", fontSize: 13,
  },

  statsContainer: {
    flexDirection: "row", paddingHorizontal: 18, gap: 10, marginBottom: 14,
  },

  statCard: {
    flex: 1, borderRadius: 14, alignItems: "center", paddingVertical: 14,
  },

  statNumber: {
    fontSize: 18, fontWeight: "bold", color: "#2563EB",
  },

  statLabel: {
    fontSize: 10, color: "#334155", marginTop: 4,
  },

  filterContainer: {
    flexDirection: "row", marginHorizontal: 18, gap: 8, marginBottom: 12,
  },

  filterButton: {
    alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: "#E2E8F0",
  },

  activeFilter: {
    backgroundColor: "#0F172A",
  },

  filterText: {
    fontSize: 11, fontWeight: "600", color: "#475569",
  },

  activeFilterText: {
    color: "#FFFFFF",
  },

  feedHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },

  feedTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#0F172A",
  },

  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16A34A",
  },

  liveText: {
    color: "#16A34A",
    fontSize: 13,
    fontWeight: "600",
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingHorizontal: 18, paddingBottom: 20, flexGrow: 1,
  },

  itemCard: {
    backgroundColor: "#FFFFFF", borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#E2E8F0", elevation: 2,
  },

  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },

  itemTitle: {
    flex: 1, fontSize: 14, fontWeight: "bold", color: "#0F172A", marginRight: 10,
  },

  statusBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },

  lostBadge: {
    backgroundColor: "#FEE2E2",
  },

  foundBadge: {
    backgroundColor: "#DCFCE7",
  },

  statusText: {
    fontSize: 10, fontWeight: "bold",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },

  infoText: {
    flex: 1, fontSize: 12, color: "#475569",
  },

  actions: {
    flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#E2E8F0",
  },

  toggleButton: {
    marginRight: "auto", flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#EFF6FF", paddingHorizontal: 10, paddingVertical: 7, borderRadius: 7,
  },

  toggleText: {
    fontSize: 11, fontWeight: "600", color: "#2563EB",
  },

  editButton: {
    backgroundColor: "#F1F5F9", padding: 8, borderRadius: 8,
  },

  deleteButton: {
    backgroundColor: "#FEF2F2", padding: 8, borderRadius: 8,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  loadingText: {
    marginTop: 10,
    color: "#64748B",
  },

  emptyContainer: {
    alignItems: "center", paddingTop: 65, paddingHorizontal: 10,
  },

  emptyTitle: {
    fontSize: 14, fontWeight: "bold", color: "#334155", marginTop: 12,
  },

  emptyText: {
    fontSize: 11, color: "#94A3B8", marginTop: 5, textAlign: "center",
  },

  modalOverlay: {
    flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.48)",
  },

  modalContent: {
    backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 24,
  },

  modalHandle: {
    width: 40,
    height: 5,
    borderRadius: 5,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginBottom: 18,
  },

  modalHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 26,
  },

  modalTitle: {
    fontSize: 16, fontWeight: "bold", color: "#0F172A",
  },

  inputLabel: {
    fontSize: 11, fontWeight: "600", color: "#334155", marginBottom: 5,
  },

  input: {
    backgroundColor: "#F5F7F9", borderWidth: 1, borderColor: "#CBD5E1", borderRadius: 9, paddingHorizontal: 13, paddingVertical: 11, fontSize: 12, marginBottom: 12, color: "#0F172A",
  },

  statusSelector: {
    flexDirection: "row", gap: 10, marginBottom: 12,
  },

  statusOption: {
    flex: 1, paddingVertical: 11, borderRadius: 9, borderWidth: 1, borderColor: "#CBD5E1", alignItems: "center",
  },

  lostStat: { backgroundColor: "#FEF2F2" },
  foundStat: { backgroundColor: "#ECFDF3" },
  selectedLost: { backgroundColor: "#DC2626", borderColor: "#DC2626" },
  selectedFound: { backgroundColor: "#16A34A", borderColor: "#16A34A" },
  selectedStatus: {
    backgroundColor: "#2563EB",
    borderColor: "#2563EB",
  },

  statusOptionText: {
    fontSize: 12, fontWeight: "600", color: "#475569",
  },

  selectedStatusText: {
    color: "#FFFFFF",
  },

  saveButton: {
    backgroundColor: "#2563EB", paddingVertical: 15, borderRadius: 12, alignItems: "center", marginTop: 6,
  },

  saveButtonText: {
    color: "#FFFFFF", fontSize: 12, fontWeight: "bold",
  },
});