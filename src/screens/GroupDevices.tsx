import React, { useCallback, useState } from "react";

import {
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  DeviceEventEmitter,
} from "react-native";

import {
  Folder,
  Monitor,
  Share2,
  Pencil,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
} from "lucide-react-native";

import { useFocusEffect } from "@react-navigation/native";

import Text from "../components/AppText";
import api from "../lib/api";
import AppLayout from "./Layout";
import ShareGroupModal from "../modal/ShareGroupModal";
import AddGroupModal from "../modal/AddGroupModal";
import AddFrameModal from "../modal/AddFramemodal";
import { useAdmin } from "../context/AdminContext";

interface Group {
  id: string;
  name: string;
  description?: string;
  frameCount: number;
  isSystemDefault?: boolean;
  isShared?: boolean;
}

interface GroupsResponse {
  data: Group[];
  meta?: {
    page: number;
    limit?: number;
    total: number;
    totalPages: number;
    hasNext?: boolean;
    hasPrevious?: boolean;
  };
}

export default function GroupDevices({ navigation }: any) {
  // ADMIN CONTEXT

  const { canManageGroups, loading: adminLoading } = useAdmin();

  // GROUPS

  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // PAGINATION

  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<GroupsResponse["meta"] | null>(null);

  // ADD GROUP MODAL

  const [showCreateModal, setShowCreateModal] = useState(false);

  // EDIT GROUP MODAL

  const [showEditModal, setShowEditModal] = useState(false);
  const [groupToEdit, setGroupToEdit] = useState<Group | null>(null);

  // ADD DEVICE MODAL

  const [showAddDeviceModal, setShowAddDeviceModal] = useState(false);

  // SHARE GROUP

  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);

  // DELETE GROUP

  const [deleteLoading, setDeleteLoading] = useState(false);

  // DEFAULT GROUP CHECK

  const isDefaultGroup = (group: Group) => {
    return (
      group.isSystemDefault === true ||
      group.name?.toLowerCase().includes("default")
    );
  };

  // Default Group has no Share/Edit/Delete actions.

  const canManageGroup = (group: Group) => {
    return canManageGroups && !isDefaultGroup(group);
  };

  // FETCH GROUPS

  const fetchGroups = useCallback(
    async (currentPage: number = page) => {
      try {
        setLoading(true);

        const response = await api.get<GroupsResponse>(
          `/frame-groups?page=${currentPage}`
        );

        const fetchedGroups = response.data?.data ?? [];
        const pagination = response.data?.meta ?? null;

        setMeta(pagination);

        // If exactly one Default Group exists, open Frames automatically.

        if (
          currentPage === 1 &&
          fetchedGroups.length === 1 &&
          isDefaultGroup(fetchedGroups[0])
        ) {
          setGroups([]);

          navigation.navigate("Frame", {
            groupId: fetchedGroups[0].id,
            groupName: fetchedGroups[0].name,
            groupCount: 1,
          });

          return;
        }

        setGroups(fetchedGroups);
      } catch (error: any) {
        console.log(
          "Fetch groups error:",
          error?.response?.data || error
        );

        setGroups([]);
        setMeta(null);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [navigation, page]
  );

  // REFRESH WHEN SCREEN GETS FOCUS

  useFocusEffect(
    useCallback(() => {
      fetchGroups(page);
    }, [fetchGroups, page])
  );

  // PULL TO REFRESH

  const onRefresh = () => {
    setRefreshing(true);
    fetchGroups(page);
  };

  // NOTIFY SIDEBAR THAT GROUPS HAVE CHANGED

  const notifyGroupsUpdated = () => {
    DeviceEventEmitter.emit("groupsUpdated");
  };

  // OPEN GROUP

  const openGroup = (group: Group) => {
    navigation.navigate("Frame", {
      groupId: group.id,
      groupName: group.name,
      groupCount: meta?.total ?? groups.length,
    });
  };

  // ---------------------------------------------------
  // ADD DEVICE  ->  opens AddFrameModal
  // ---------------------------------------------------

  const handleAddDevice = () => {
    if (groups.length === 0) {
      Alert.alert("No Groups", "Please create a group first.");
      return;
    }

    setShowAddDeviceModal(true);
  };

  const closeAddDeviceModal = () => {
    setShowAddDeviceModal(false);
  };

  // Called by AddFrameModal after the device was claimed.
  const handleDeviceAdded = async () => {
    notifyGroupsUpdated();
    await fetchGroups(page); // refresh device counts
  };

  // ---------------------------------------------------
  // ADD GROUP  ->  opens AddGroupModal
  // ---------------------------------------------------

  const handleAddGroup = () => {
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
  };

  // Called by AddGroupModal after the group was created.
  const handleGroupCreated = async () => {
    notifyGroupsUpdated();

    if (page !== 1) {
      setPage(1); // focus effect will reload page 1
    } else {
      await fetchGroups(1);
    }
  };

  // ---------------------------------------------------
  // EDIT GROUP  ->  opens AddGroupModal in edit mode
  // ---------------------------------------------------

  const handleEditGroup = (group: Group) => {
    setGroupToEdit(group);
    setShowEditModal(true);
  };

  const closeEditModal = () => {
    setShowEditModal(false);
    setGroupToEdit(null);
  };

  // Called by AddGroupModal after the group was updated.
  const handleGroupUpdated = async () => {
    notifyGroupsUpdated();
    await fetchGroups(page);
  };

  // SHARE GROUP

  const handleShareGroup = (group: Group) => {
    setSelectedGroup(group);
    setShowShareModal(true);
  };

  const closeShareModal = () => {
    setShowShareModal(false);
    setSelectedGroup(null);
  };

  // DELETE GROUP

  const confirmDeleteGroup = async (group: Group) => {
    try {
      setDeleteLoading(true);

      await api.delete(`/frame-groups/${group.id}`);

      Alert.alert("Success", "Group deleted successfully.");

      notifyGroupsUpdated();

      const remainingGroups = groups.filter(
        (item) => item.id !== group.id
      );

      if (remainingGroups.length === 0 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        await fetchGroups(page);
      }
    } catch (error: any) {
      console.log(
        "Delete group error:",
        error?.response?.data || error
      );

      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to delete group."
      );
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleDeleteGroup = (group: Group) => {
    Alert.alert(
      "Delete Group",
      `Are you sure you want to delete "${group.name}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => confirmDeleteGroup(group),
        },
      ]
    );
  };

  // PAGINATION

  const handlePreviousPage = () => {
    if (page > 1) {
      setPage((previous) => previous - 1);
    }
  };

  const handleNextPage = () => {
    if (meta && (meta.hasNext ?? page < meta.totalPages)) {
      setPage((previous) => previous + 1);
    }
  };

  // GROUP CARD

  const renderGroup = ({ item }: { item: Group }) => {
    const showActions = canManageGroup(item);

    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => openGroup(item)}
        className="mb-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#1a1a1a]"
      >
        <View className="flex-row items-center">
          {/* FOLDER ICON */}

          <View className="h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-900/30">
            <Folder size={23} color="#60A5FA" />
          </View>

          {/* GROUP DETAILS */}

          <View className="ml-3 flex-1">
            <Text
              className="text-base font-semibold text-gray-900 dark:text-white"
              numberOfLines={2}
            >
              {item.name}
            </Text>

            <View className="mt-2 flex-row items-center">
              <Monitor size={15} color="#9CA3AF" />

              <Text className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                {item.frameCount ?? 0} Devices
              </Text>
            </View>

            {item.isShared === true && (
              <Text className="mt-1 text-xs text-blue-500">
                Shared with you
              </Text>
            )}
          </View>

          {/* SHARE / EDIT / DELETE */}

          {showActions && (
            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => handleShareGroup(item)}
                activeOpacity={0.7}
                className="p-2"
                hitSlop={4}
              >
                <Share2 size={19} color="#60A5FA" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleEditGroup(item)}
                activeOpacity={0.7}
                className="p-2"
                hitSlop={4}
              >
                <Pencil size={19} color="#9CA3AF" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleDeleteGroup(item)}
                activeOpacity={0.7}
                disabled={deleteLoading}
                className="p-2"
                hitSlop={4}
              >
                <Trash2 size={19} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // MAIN UI

  return (
    <AppLayout>
      <View className="flex-1 px-4 pt-5">
        {/* HEADER */}

        <View className="mb-5">
          <View className="flex-row items-center justify-between">
            <View className="mr-2 flex-1">
              <Text className="text-2xl font-bold text-gray-900 dark:text-white">
                Groups
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Manage device groups
              </Text>
            </View>

            {/* HEADER ACTIONS */}

            {!adminLoading && (
              <View className="flex-row items-center gap-2">
                {canManageGroups && (
                  <TouchableOpacity
                    onPress={handleAddGroup}
                    activeOpacity={0.8}
                    className="flex-row items-center rounded-lg bg-blue-500 px-3 py-2.5"
                  >
                    <Plus size={17} color="#FFFFFF" />

                    <Text className="ml-1 text-sm font-semibold text-white">
                      Add Group
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={handleAddDevice}
                  activeOpacity={0.8}
                  className="flex-row items-center rounded-lg bg-blue-500 px-3 py-2.5"
                >
                  <Plus size={17} color="#FFFFFF" />

                  <Text className="ml-1 text-sm font-semibold text-white">
                    Add Device
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {/* LOADING */}

        {loading && groups.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#60A5FA" />

            <Text className="mt-3 text-gray-500 dark:text-gray-400">
              Loading groups...
            </Text>
          </View>
        ) : (
          <FlatList
            data={groups}
            renderItem={renderGroup}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: 25,
              flexGrow: groups.length === 0 ? 1 : 0,
            }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor="#60A5FA"
              />
            }
            ListEmptyComponent={
              <View className="flex-1 items-center justify-center">
                <Folder size={48} color="#9CA3AF" />

                <Text className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
                  No groups found
                </Text>

                <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  No device groups are available.
                </Text>
              </View>
            }
          />
        )}

        {/* PAGINATION */}

        {!loading && meta && groups.length > 0 && meta.totalPages > 1 && (
          <View className="flex-row items-center justify-between border-t border-gray-200 py-4 dark:border-gray-800">
            <TouchableOpacity
              onPress={handlePreviousPage}
              disabled={!(meta.hasPrevious ?? page > 1)}
              className="flex-row items-center rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-700"
            >
              <ChevronLeft
                size={17}
                color={page > 1 ? "#60A5FA" : "#9CA3AF"}
              />

              <Text className="ml-1 text-sm text-gray-700 dark:text-gray-300">
                Previous
              </Text>
            </TouchableOpacity>

            <Text className="text-sm text-gray-500 dark:text-gray-400">
              Page {meta.page} of {meta.totalPages}
            </Text>

            <TouchableOpacity
              onPress={handleNextPage}
              disabled={!(meta.hasNext ?? page < meta.totalPages)}
              className="flex-row items-center rounded-lg border border-gray-300 px-3 py-2 dark:border-gray-700"
            >
              <Text className="mr-1 text-sm text-gray-700 dark:text-gray-300">
                Next
              </Text>

              <ChevronRight
                size={17}
                color={
                  page < meta.totalPages ? "#60A5FA" : "#9CA3AF"
                }
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* ADD GROUP MODAL */}

      <AddGroupModal
        visible={showCreateModal}
        onClose={closeCreateModal}
        onCreated={handleGroupCreated}
      />

      {/* EDIT GROUP MODAL (same modal, edit mode) */}

      <AddGroupModal
        visible={showEditModal}
        onClose={closeEditModal}
        onCreated={handleGroupUpdated}
        isEdit
        groupId={groupToEdit?.id}
        initialName={groupToEdit?.name ?? ""}
        initialDescription={groupToEdit?.description ?? ""}
      />

      {/* ADD DEVICE MODAL */}

      <AddFrameModal
        visible={showAddDeviceModal}
        onClose={closeAddDeviceModal}
        onAdded={handleDeviceAdded}
        groups={groups}
        groupId={groups.length === 1 ? groups[0].id : undefined}
      />

      {/* SHARE GROUP MODAL */}

      <ShareGroupModal
        open={showShareModal}
        onClose={closeShareModal}
        groupId={selectedGroup?.id || ""}
        groupName={selectedGroup?.name || ""}
      />
    </AppLayout>
  );
}