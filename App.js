import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  SafeAreaView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "SNEAKER_VAULT_V1";

const uid = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const toNumberOrNull = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

const money = (n) => (typeof n === "number" ? `$${n.toFixed(2)}` : "—");

export default function App() {
  const [tab, setTab] = useState("COLLECTION");
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");

  // Add form
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [size, setSize] = useState("");
  const [price, setPrice] = useState("");
  const [photo, setPhoto] = useState(null);

  // Add refs (for Next button behavior)
  const addModelRef = useRef(null);
  const addSizeRef = useRef(null);
  const addPriceRef = useRef(null);

  // Edit modal
  const [editing, setEditing] = useState(null);
  const [eBrand, setEBrand] = useState("");
  const [eModel, setEModel] = useState("");
  const [eSize, setESize] = useState("");
  const [ePrice, setEPrice] = useState("");
  const [ePhoto, setEPhoto] = useState(null);

  // Edit refs
  const editModelRef = useRef(null);
  const editSizeRef = useRef(null);
  const editPriceRef = useRef(null);

  // Load / Save
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((r) => {
      if (r) setItems(JSON.parse(r));
    });
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const stats = useMemo(() => {
    const total = items.reduce((s, i) => s + (i.price || 0), 0);
    return { count: items.length, total };
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      `${i.brand} ${i.model} ${i.size}`.toLowerCase().includes(q)
    );
  }, [items, search]);

  // Photo picker (camera OR gallery)
  const pickPhoto = async (setter) => {
    const cam = await ImagePicker.requestCameraPermissionsAsync();
    const lib = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (cam.status !== "granted" || lib.status !== "granted") {
      Alert.alert("Permission required", "Allow Camera and Photos.");
      return;
    }

    Alert.alert("Add photo", "Choose source", [
      {
        text: "Camera",
        onPress: async () => {
          const r = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });
          if (!r.canceled) setter(r.assets[0].uri);
        },
      },
      {
        text: "Gallery",
        onPress: async () => {
          const r = await ImagePicker.launchImageLibraryAsync({
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
          });
          if (!r.canceled) setter(r.assets[0].uri);
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // Add sneaker
  const addSneaker = () => {
    if (!brand.trim()) {
      Alert.alert("Brand is required");
      return;
    }
    const newItem = {
      id: uid(),
      brand: brand.trim(),
      model: model.trim(),
      size: size.trim(),
      price: toNumberOrNull(price),
      photo: photo || null,
      createdAt: Date.now(),
    };
    setItems((p) => [newItem, ...p]);

    setBrand("");
    setModel("");
    setSize("");
    setPrice("");
    setPhoto(null);
    setTab("COLLECTION");
  };

  // Open edit
  const openEdit = (item) => {
    setEditing(item);
    setEBrand(item.brand ?? "");
    setEModel(item.model ?? "");
    setESize(item.size ?? "");
    setEPrice(item.price !== null && item.price !== undefined ? String(item.price) : "");
    setEPhoto(item.photo ?? null);
  };

  const closeEdit = () => setEditing(null);

  const saveEdit = () => {
    if (!eBrand.trim()) {
      Alert.alert("Brand is required");
      return;
    }
    const updated = {
      ...editing,
      brand: eBrand.trim(),
      model: eModel.trim(),
      size: eSize.trim(),
      price: toNumberOrNull(ePrice),
      photo: ePhoto || null,
      updatedAt: Date.now(),
    };
    setItems((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    closeEdit();
  };

  const deleteSneaker = (item) => {
    Alert.alert("Delete sneaker?", `${item.brand} ${item.model || ""}`.trim(), [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => setItems((prev) => prev.filter((x) => x.id !== item.id)),
      },
    ]);
  };

  const clearAll = () => {
    Alert.alert("Clear all sneakers?", "This removes your whole collection.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear All", style: "destructive", onPress: () => setItems([]) },
    ]);
  };

  const keyboardDismissMode = Platform.OS === "ios" ? "interactive" : "on-drag";

  return (
    <SafeAreaView style={styles.app}>
      {/* header */}
      <View style={styles.header}>
        <Text style={styles.title}>Sneaker Vault</Text>
        {tab === "COLLECTION" ? (
          <TouchableOpacity onPress={clearAll} style={styles.headerBtn}>
            <Text style={styles.headerBtnText}>Clear</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={() => setTab("COLLECTION")} style={styles.headerBtn}>
            <Text style={styles.headerBtnText}>Back</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* tabs */}
      <View style={styles.tabs}>
        {["COLLECTION", "ADD", "STATS"].map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* COLLECTION */}
      {tab === "COLLECTION" && (
        <View style={styles.screen}>
          <Text style={styles.h1}>All Sneakers</Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search sneakers..."
            placeholderTextColor="#9AA0A6"
            style={styles.input}
          />

          <FlatList
            data={filtered}
            keyExtractor={(i) => i.id}
            ListEmptyComponent={<Text style={styles.empty}>No sneakers yet</Text>}
            contentContainerStyle={{ paddingBottom: 20 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => openEdit(item)}
                style={styles.card}
              >
                {item.photo ? (
                  <Image source={{ uri: item.photo }} style={styles.thumb} />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    <Text style={styles.noPhotoText}>No Photo</Text>
                    <Text style={styles.tapHint}>Tap to add</Text>
                  </View>
                )}

                <View style={{ flex: 1 }}>
                  <Text style={styles.cardTitle}>
                    {item.brand}
                    {item.model ? ` • ${item.model}` : ""}
                  </Text>
                  <Text style={styles.meta}>
                    Size: {item.size || "—"} • Price: {money(item.price)}
                  </Text>

                  <View style={styles.rowBtns}>
                    <TouchableOpacity onPress={() => openEdit(item)} style={styles.smallBtn}>
                      <Text style={styles.smallBtnText}>Edit</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => deleteSneaker(item)}
                      style={[styles.smallBtn, styles.dangerBtn]}
                    >
                      <Text style={[styles.smallBtnText, styles.dangerText]}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      {/* ADD */}
      {tab === "ADD" && (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={keyboardDismissMode}
            contentContainerStyle={[styles.screen, { paddingBottom: 40, flexGrow: 1 }]}
          >
            <Text style={styles.h1}>Add Sneaker</Text>

            <TouchableOpacity activeOpacity={0.9} onPress={() => pickPhoto(setPhoto)}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photoBox} />
              ) : (
                <View style={styles.photoBoxEmpty}>
                  <Text style={styles.photoEmptyText}>No photo yet</Text>
                  <Text style={styles.photoTapText}>Tap to add (Camera / Gallery)</Text>
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.label}>Brand *</Text>
            <TextInput
              value={brand}
              onChangeText={setBrand}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => addModelRef.current?.focus()}
            />

            <Text style={styles.label}>Model</Text>
            <TextInput
              ref={addModelRef}
              value={model}
              onChangeText={setModel}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => addSizeRef.current?.focus()}
            />

            <Text style={styles.label}>Size</Text>
            <TextInput
              ref={addSizeRef}
              value={size}
              onChangeText={setSize}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => addPriceRef.current?.focus()}
            />

            <Text style={styles.label}>Price</Text>
            <TextInput
              ref={addPriceRef}
              value={price}
              onChangeText={setPrice}
              style={styles.input}
              keyboardType={Platform.OS === "ios" ? "decimal-pad" : "numeric"}
              returnKeyType="done"
              onSubmitEditing={addSneaker}
            />

            <TouchableOpacity style={styles.saveBtn} onPress={addSneaker}>
              <Text style={styles.saveText}>Save to Vault</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* STATS */}
      {tab === "STATS" && (
        <View style={styles.screen}>
          <Text style={styles.h1}>Stats</Text>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total sneakers</Text>
            <Text style={styles.statValue}>{stats.count}</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total collection value</Text>
            <Text style={styles.statValue}>{money(stats.total)}</Text>
          </View>
        </View>
      )}

      {/* EDIT MODAL */}
      <Modal visible={!!editing} animationType="slide" onRequestClose={closeEdit}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Sneaker</Text>
            <TouchableOpacity onPress={closeEdit} style={styles.headerBtn}>
              <Text style={styles.headerBtnText}>Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={keyboardDismissMode}
            contentContainerStyle={[styles.screen, { paddingBottom: 40, flexGrow: 1 }]}
          >
            <TouchableOpacity activeOpacity={0.9} onPress={() => pickPhoto(setEPhoto)}>
              {ePhoto ? (
                <Image source={{ uri: ePhoto }} style={styles.photoBox} />
              ) : (
                <View style={styles.photoBoxEmpty}>
                  <Text style={styles.photoEmptyText}>No photo yet</Text>
                  <Text style={styles.photoTapText}>Tap to add (Camera / Gallery)</Text>
                </View>
              )}
            </TouchableOpacity>

            {ePhoto ? (
              <TouchableOpacity
                onPress={() => setEPhoto(null)}
                style={[styles.smallBtn, { alignSelf: "flex-start", marginTop: 10 }]}
              >
                <Text style={styles.smallBtnText}>Remove Photo</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.label}>Brand *</Text>
            <TextInput
              value={eBrand}
              onChangeText={setEBrand}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => editModelRef.current?.focus()}
            />

            <Text style={styles.label}>Model</Text>
            <TextInput
              ref={editModelRef}
              value={eModel}
              onChangeText={setEModel}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => editSizeRef.current?.focus()}
            />

            <Text style={styles.label}>Size</Text>
            <TextInput
              ref={editSizeRef}
              value={eSize}
              onChangeText={setESize}
              style={styles.input}
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => editPriceRef.current?.focus()}
            />

            <Text style={styles.label}>Price</Text>
            <TextInput
              ref={editPriceRef}
              value={ePrice}
              onChangeText={setEPrice}
              style={styles.input}
              keyboardType={Platform.OS === "ios" ? "decimal-pad" : "numeric"}
              returnKeyType="done"
              onSubmitEditing={saveEdit}
            />

            <TouchableOpacity style={styles.saveBtn} onPress={saveEdit}>
              <Text style={styles.saveText}>Save Changes</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.saveBtn, { backgroundColor: "#EEE" }]}
              onPress={() => deleteSneaker(editing)}
            >
              <Text style={[styles.saveText, { color: "#B42318" }]}>Delete Sneaker</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: "#fff" },

  header: {
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  title: { fontSize: 22, fontWeight: "900", color: "#111" },
  headerBtn: {
    backgroundColor: "#111",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  headerBtnText: { color: "#fff", fontWeight: "800" },

  tabs: { flexDirection: "row", padding: 16, gap: 8 },
  tab: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#eee",
    alignItems: "center",
  },
  tabActive: { backgroundColor: "#111" },
  tabText: { fontWeight: "900", color: "#111" },
  tabTextActive: { color: "#fff" },

  screen: { padding: 16 },
  h1: { fontSize: 22, fontWeight: "900", marginBottom: 12, color: "#111" },

  label: { fontWeight: "900", color: "#111", marginBottom: 6, marginTop: 8 },

  input: {
    backgroundColor: "#f3f4f6",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    fontSize: 16,
    color: "#111",
  },

  empty: { textAlign: "center", color: "#666", marginTop: 40, fontWeight: "700" },

  card: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 12,
    padding: 12,
    borderWidth: 1,
    borderRadius: 16,
    borderColor: "#eee",
    backgroundColor: "#fff",
  },
  thumb: { width: 70, height: 70, borderRadius: 14, backgroundColor: "#eee" },
  thumbPlaceholder: {
    width: 70,
    height: 70,
    borderRadius: 14,
    backgroundColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
  },
  noPhotoText: { fontWeight: "900", color: "#444", fontSize: 12 },
  tapHint: { marginTop: 2, color: "#111", fontWeight: "900", fontSize: 11 },

  cardTitle: { fontWeight: "900", fontSize: 16, color: "#111" },
  meta: { color: "#666", marginTop: 6, fontWeight: "700" },

  rowBtns: { flexDirection: "row", gap: 8, marginTop: 10 },
  smallBtn: {
    backgroundColor: "#111",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  smallBtnText: { color: "#fff", fontWeight: "900" },
  dangerBtn: { backgroundColor: "#EEE" },
  dangerText: { color: "#B42318" },

  photoBox: { width: "100%", height: 200, borderRadius: 16, marginBottom: 12 },
  photoBoxEmpty: {
    height: 200,
    borderRadius: 16,
    backgroundColor: "#eee",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  photoEmptyText: { fontWeight: "900", color: "#555" },
  photoTapText: { marginTop: 6, fontWeight: "900", color: "#111" },

  saveBtn: {
    backgroundColor: "#111",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    marginTop: 6,
  },
  saveText: { color: "#fff", fontWeight: "900", fontSize: 16 },

  statCard: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  statLabel: { color: "#666", fontWeight: "900", marginBottom: 8 },
  statValue: { fontSize: 28, fontWeight: "900", color: "#111" },

  modal: { flex: 1, backgroundColor: "#fff" },
  modalHeader: {
    padding: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  modalTitle: { fontSize: 18, fontWeight: "900", color: "#111" },
});
