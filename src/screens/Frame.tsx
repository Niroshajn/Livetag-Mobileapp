// import React, { useCallback, useEffect, useMemo, useState } from "react";
// import {
//   ActivityIndicator,
//   Alert,
//   FlatList,
//   Image,
//   Modal,
//   Pressable,
//   ScrollView,
//   TextInput,
//   TouchableOpacity,
//   View,
// } from "react-native";
// import {
//   Monitor,
//   Trash2,
//   Settings,
//   Battery,
//   Wifi,
//   Signal,
//   ChevronRight,
//   Plus,
//   Folder,
//   List,
//   X,
//   Check,
// } from "lucide-react-native";
// import { useColorScheme } from "nativewind";

// import Text from "../components/AppText";
// import api from "../lib/api";
// import AppLayout from "./Layout";

// import AddFrameModal from "../modal/AddFramemodal";
// import AddGroupModal from "../modal/AddGroupModal";
// import DeviceSettingsModal from "../modal/DeviceSettingsModal";
// import DeleteModal from "../modal/DeleteModal";

// import { Frame } from "../types/Frame";

// type Orientation = "portrait" | "landscape";

// interface DeviceFrame extends Frame {
//   orientation?: Orientation;
//   width?: number;
//   height?: number;
//   modelNo?: string;
//   friendlyId?: string;
//   battery?: number;
//   wifiSSID?: string;
//   signalStrength?: number;
//   previewImageUrl?: string;
//   status?: "online" | "offline";
//   updatedAt?: string;
// }

// interface RouteParams {
//   groupId?: string;
//   groupName?: string;
//   groupCount?: number;
//   roles?: string[];
//   selectedPluginId?: string;
// }

// interface Group {
//   id: string;
//   name: string;
//   description?: string;
//   frameCount: number;
//   isSystemDefault?: boolean;
// }

// interface PageMeta {
//   page: number;
//   limit: number;
//   total: number;
//   totalPages: number;
//   hasNext: boolean;
//   hasPrevious: boolean;
// }

// interface GroupsResponse {
//   data: Group[];
//   meta?: PageMeta;
// }

// interface Plugin {
//   pluginId: string;
//   pluginName: string;
//   [key: string]: any;
// }

// function isDeviceOnline(updatedAt?: string) {
//   if (!updatedAt) return false;

//   const timestamp = new Date(updatedAt).getTime();

//   if (Number.isNaN(timestamp)) return false;

//   const diff = Date.now() - timestamp;

//   return diff >= 0 && diff < 86400000;
// }

// function timeAgo(date?: string) {
//   if (!date) return "Never";

//   const diff = Date.now() - new Date(date).getTime();

//   if (Number.isNaN(diff) || diff < 0) return "Never";

//   const hours = Math.floor(diff / 3600000);

//   if (hours < 1) return "Just now";
//   if (hours < 24) return `${hours}h ago`;

//   return `${Math.floor(hours / 24)}d ago`;
// }

// const getDefaultOrientation = (
//   width?: number,
//   height?: number
// ): Orientation => {
//   if (!width || !height) return "landscape";

//   return width >= height ? "landscape" : "portrait";
// };

// const getOrientedDimensions = (
//   width?: number,
//   height?: number,
//   orientation: Orientation = "landscape"
// ) => {
//   const originalWidth = Number(width) || 800;
//   const originalHeight = Number(height) || 480;

//   const landscapeWidth = Math.max(originalWidth, originalHeight);
//   const landscapeHeight = Math.min(originalWidth, originalHeight);

//   return orientation === "portrait"
//     ? { width: landscapeHeight, height: landscapeWidth }
//     : { width: landscapeWidth, height: landscapeHeight };
// };

// export default function FramesScreen({ navigation, route }: any) {
//   const { colorScheme } = useColorScheme();
//   const isDark = colorScheme === "dark";

//   const params: RouteParams = route?.params || {};

//   const selectedGroupId = params.groupId;
//   const groupName = params.groupName;
//   const selectedPluginId = params.selectedPluginId;

//   // --------------------------------------------
//   // STATE
//   // --------------------------------------------

//   const [frames, setFrames] = useState<DeviceFrame[]>([]);
//   const [groups, setGroups] = useState<Group[]>([]);
//   const [totalGroups, setTotalGroups] = useState(0);
//   const [currentGroup, setCurrentGroup] = useState<Group | null>(null);

//   const [loading, setLoading] = useState(true);
//   const [page, setPage] = useState(1);
//   const [meta, setMeta] = useState<PageMeta | null>(null);

//   const [isAdmin, setIsAdmin] = useState(false);

//   const [showAddPopup, setShowAddPopup] = useState(false);
//   const [showGroupPopup, setShowGroupPopup] = useState(false);

//   const [selectedDevice, setSelectedDevice] = useState<Frame | null>(null);
//   const [openSettingsModal, setOpenSettingsModal] = useState(false);

//   const [showDeleteModal, setShowDeleteModal] = useState(false);
//   const [selectedId, setSelectedId] = useState<string | null>(null);

//   const [updatingOrientationId, setUpdatingOrientationId] =
//     useState<string | null>(null);

//   const [expandedMoveDeviceId, setExpandedMoveDeviceId] =
//     useState<string | null>(null);

//   const [movingDeviceId, setMovingDeviceId] = useState<string | null>(null);

//   // Add Playlist states
//   const [showPluginModal, setShowPluginModal] = useState(false);
//   const [showPlaylistItemModal, setShowPlaylistItemModal] = useState(false);
//   const [plugins, setPlugins] = useState<Plugin[]>([]);
//   const [selectedPlugin, setSelectedPlugin] = useState<Plugin | null>(null);
//   const [loadingPlugins, setLoadingPlugins] = useState(false);
//   const [savingPlaylist, setSavingPlaylist] = useState(false);
//   const [playlistItemName, setPlaylistItemName] = useState("");

//   // --------------------------------------------
//   // WEB-EQUIVALENT GROUP CONDITIONS
//   // --------------------------------------------

//   const hasMultipleGroups = totalGroups > 1;

//   const isDefaultGroup = currentGroup?.isSystemDefault === true;

//   // Web: default group + one group + admin
//   const showAddGroupButton =
//     isAdmin && isDefaultGroup && !hasMultipleGroups;

//   // Web: non-default group + multiple groups
//   const showPlaylistButton =
//     !isDefaultGroup && hasMultipleGroups && !!selectedGroupId;

//   // Web: Select mode
//   const isSelectMode = Boolean(selectedPluginId);

//   // --------------------------------------------
//   // ADMIN CHECK
//   // --------------------------------------------

//   useEffect(() => {
//     let active = true;

//     const fetchAdmin = async () => {
//       try {
//         const res = await api.get("/auth/user/me");
//         const user = res.data?.data ?? res.data;

//         const admin =
//           Array.isArray(user?.roles) &&
//           user.roles.some((role: any) => {
//             const name =
//               typeof role === "string"
//                 ? role
//                 : role?.name ?? role?.roleName;

//             return String(name ?? "").trim().toLowerCase() === "admin";
//           });

//         if (active) setIsAdmin(admin);
//       } catch (error: any) {
//         console.log(
//           "Admin check failed:",
//           error?.response?.data || error
//         );

//         if (active) setIsAdmin(false);
//       }
//     };

//     fetchAdmin();

//     return () => {
//       active = false;
//     };
//   }, []);

//   // --------------------------------------------
//   // FETCH GROUPS
//   // --------------------------------------------

//   const fetchGroups = useCallback(async () => {
//     try {
//       const res = await api.get<GroupsResponse>("/frame-groups");

//       const groupData = res.data?.data ?? [];

//       const apiTotal = Number(res.data?.meta?.total);

//       const actualTotal =
//         Number.isFinite(apiTotal) && apiTotal >= 0
//           ? apiTotal
//           : groupData.length;

//       setGroups(groupData);
//       setTotalGroups(actualTotal);

//       const found = selectedGroupId
//         ? groupData.find(
//             (group) => String(group.id) === String(selectedGroupId)
//           )
//         : groupData.find((group) => group.isSystemDefault === true);

//       setCurrentGroup(found ?? null);

//       console.log("MOBILE GROUP STATE", {
//         selectedGroupId,
//         isAdmin,
//         totalGroups: actualTotal,
//         currentGroup: found?.name,
//         isDefaultGroup: found?.isSystemDefault,
//       });
//     } catch (error: any) {
//       console.log(
//         "Fetch groups error:",
//         error?.response?.data || error
//       );

//       setGroups([]);
//       setTotalGroups(0);
//       setCurrentGroup(null);
//     }
//   }, [selectedGroupId, isAdmin]);

//   // --------------------------------------------
//   // FETCH FRAMES
//   // --------------------------------------------

//   const fetchFrames = useCallback(async () => {
//     try {
//       setLoading(true);

//       const endpoint = selectedGroupId
//         ? `/frame-groups/${selectedGroupId}/frames?page=${page}`
//         : `/frames?page=${page}`;

//       const res = await api.get(endpoint);
//       const response = res.data;

//       const data = Array.isArray(response)
//         ? response
//         : response?.data ?? [];

//       setMeta(response?.meta ?? null);

//       const formatted: DeviceFrame[] = data.map((f: any) => {
//         const width =
//           f.devices?.[0]?.displayInfo?.displayResolutionWidth;

//         const height =
//           f.devices?.[0]?.displayInfo?.displayResolutionHeight;

//         const orientation: Orientation =
//           f.orientation ?? getDefaultOrientation(width, height);

//         return {
//           id: f.id,
//           name: f.name,
//           timezone: f.timezone,
//           isEnabled: f.isEnabled,
//           updatedAt: f.updatedAt,

//           previewImageUrl: f.CurrentPreviewImage
//             ? `${f.CurrentPreviewImage}?t=${Date.now()}`
//             : undefined,

//           battery: f.telemetry?.battery
//             ? Number(f.telemetry.battery)
//             : 0,

//           wifiSSID: f.telemetry?.wifiSSID ?? "Unknown",
//           signalStrength: f.telemetry?.rssi ?? 0,
//           sleepConfig: f.sleepConfig ?? null,

//           status: isDeviceOnline(f.updatedAt) ? "online" : "offline",

//           modelNo: f.devices?.[0]?.modelNo,
//           width,
//           height,
//           friendlyId: f.devices?.[0]?.friendlyId,
//           orientation,
//         };
//       });

//       setFrames(formatted);
//     } catch (error: any) {
//       console.log(
//         "Frames error:",
//         error?.response?.data || error
//       );

//       setFrames([]);
//       setMeta(null);
//     } finally {
//       setLoading(false);
//     }
//   }, [selectedGroupId, page]);

//   // --------------------------------------------
//   // EFFECTS
//   // --------------------------------------------

//   useEffect(() => {
//     setPage(1);
//   }, [selectedGroupId]);

//   useEffect(() => {
//     fetchFrames();
//   }, [fetchFrames]);

//   useEffect(() => {
//     fetchGroups();
//   }, [fetchGroups]);

//   // --------------------------------------------
//   // ORIENTATION
//   // --------------------------------------------

//   const handleOrientationChange = async (
//     device: DeviceFrame,
//     orientation: Orientation
//   ) => {
//     if (device.orientation === orientation) return;

//     try {
//       setUpdatingOrientationId(device.id);

//       await api.patch(`/frames/edit/${device.id}`, { orientation });

//       setFrames((previous) =>
//         previous.map((frame) =>
//           frame.id === device.id ? { ...frame, orientation } : frame
//         )
//       );
//     } catch (error: any) {
//       console.log(
//         "Orientation update error:",
//         error?.response?.data || error
//       );

//       Alert.alert(
//         "Error",
//         error?.response?.data?.message ||
//           "Failed to change device orientation."
//       );
//     } finally {
//       setUpdatingOrientationId(null);
//     }
//   };

//   // --------------------------------------------
//   // DEVICE SETTINGS
//   // --------------------------------------------

//   const openSettings = async (device: DeviceFrame) => {
//     try {
//       const res = await api.get<Frame>(`/frames/${device.id}`);

//       setSelectedDevice(res.data);
//       setOpenSettingsModal(true);
//     } catch (error: any) {
//       console.log(
//         "Settings error:",
//         error?.response?.data || error
//       );

//       Alert.alert("Error", "Failed to load device settings.");
//     }
//   };

//   // --------------------------------------------
//   // DELETE DEVICE
//   // --------------------------------------------

//   const deleteDevice = async (frameId: string) => {
//     try {
//       await api.delete(`/frames/${frameId}`);

//       setFrames((previous) =>
//         previous.filter((frame) => String(frame.id) !== String(frameId))
//       );

//       await fetchGroups();
//       Alert.alert("Success", "Device deleted successfully.");
//     } catch (error: any) {
//       console.log(
//         "Delete device error:",
//         error?.response?.data || error
//       );

//       Alert.alert(
//         "Error",
//         error?.response?.data?.message || "Failed to delete device."
//       );
//     }
//   };

//   // --------------------------------------------
//   // MOVE DEVICE TO GROUP
//   // --------------------------------------------

//   const moveDeviceToGroup = async (
//     groupId: string,
//     frameId: string
//   ) => {
//     try {
//       setMovingDeviceId(frameId);

//       await api.patch(`/frame-groups/${groupId}/frames/${frameId}`);

//       setExpandedMoveDeviceId(null);

//       await fetchFrames();
//       await fetchGroups();

//       Alert.alert("Success", "Device moved successfully.");
//     } catch (error: any) {
//       console.log(
//         "Move device error:",
//         error?.response?.data || error
//       );

//       Alert.alert(
//         "Error",
//         error?.response?.data?.message || "Failed to move device."
//       );
//     } finally {
//       setMovingDeviceId(null);
//     }
//   };

//   // --------------------------------------------
//   // NAVIGATION
//   // --------------------------------------------

//   const openPlaylist = (device: DeviceFrame) => {
//     const orientation =
//       device.orientation ??
//       getDefaultOrientation(device.width, device.height);

//     const dimensions = getOrientedDimensions(
//       device.width,
//       device.height,
//       orientation
//     );

//     navigation.navigate("PlayList", {
//       id: device.id,
//       selectedPluginId,
//       deviceName: device.name,
//       modelNo: device.modelNo,
//       Modelno: device.modelNo,
//       width: dimensions.width,
//       height: dimensions.height,
//       orientation,
//     });
//   };

//   const openGroupPlaylist = () => {
//     if (!selectedGroupId) {
//       Alert.alert("Error", "Group not found.");
//       return;
//     }

//     navigation.navigate("GroupPlaylist", {
//       groupId: selectedGroupId,
//       groupName: groupName || currentGroup?.name,
//     });
//   };

//   // --------------------------------------------
//   // ADD PLAYLIST: LOAD PLUGINS
//   // --------------------------------------------

//   const openAddPlaylist = async () => {
//     try {
//       setLoadingPlugins(true);
//       setShowPluginModal(true);

//       // This endpoint must match the plugin-list endpoint in your web app.
//       const res = await api.get("/plugins");

//       const response = res.data;
//       const pluginData = Array.isArray(response)
//         ? response
//         : response?.data ?? [];

//       setPlugins(
//         pluginData.map((plugin: any) => ({
//           ...plugin,
//           pluginId: String(
//             plugin.pluginId ?? plugin.id ?? plugin._id
//           ),
//           pluginName:
//             plugin.pluginName ?? plugin.name ?? plugin.title ?? "Plugin",
//         }))
//       );
//     } catch (error: any) {
//       console.log(
//         "Plugin fetch error:",
//         error?.response?.data || error
//       );

//       setShowPluginModal(false);

//       Alert.alert(
//         "Error",
//         error?.response?.data?.message || "Failed to load plugins."
//       );
//     } finally {
//       setLoadingPlugins(false);
//     }
//   };

//   const choosePlugin = (plugin: Plugin) => {
//     setSelectedPlugin(plugin);
//     setShowPluginModal(false);
//     setPlaylistItemName("");
//     setShowPlaylistItemModal(true);
//   };

//   // --------------------------------------------
//   // ADD PLAYLIST ITEM
//   // --------------------------------------------

//   const savePlaylistItem = async () => {
//     if (!selectedGroupId || !selectedPlugin) {
//       Alert.alert("Error", "Group or plugin not found.");
//       return;
//     }

//     if (!playlistItemName.trim()) {
//       Alert.alert("Required", "Please enter a playlist item name.");
//       return;
//     }

//     try {
//       setSavingPlaylist(true);

//       // Confirm the exact payload and endpoint against your web API.
//       await api.post("/playlist/items", {
//         frameId: selectedGroupId,
//         pluginId: selectedPlugin.pluginId,
//         name: playlistItemName.trim(),
//         isGroup: true,
//       });

//       setShowPlaylistItemModal(false);
//       setSelectedPlugin(null);
//       setPlaylistItemName("");

//       Alert.alert("Success", "Playlist item added successfully.");
//     } catch (error: any) {
//       console.log(
//         "Save playlist item error:",
//         error?.response?.data || error
//       );

//       Alert.alert(
//         "Error",
//         error?.response?.data?.message ||
//           "Failed to add playlist item. Check the playlist API endpoint and payload."
//       );
//     } finally {
//       setSavingPlaylist(false);
//     }
//   };

//   // --------------------------------------------
//   // DEVICE CARD
//   // --------------------------------------------

//   const renderItem = ({ item }: { item: DeviceFrame }) => {
//     const online = item.status === "online";

//     const orientation =
//       item.orientation ??
//       getDefaultOrientation(item.width, item.height);

//     const isUpdatingOrientation =
//       updatingOrientationId === item.id;

//     const isMoving = movingDeviceId === item.id;

//     const busy = isUpdatingOrientation || isMoving;

//     const availableGroups = groups.filter(
//       (group) => String(group.id) !== String(selectedGroupId)
//     );

//     const iconColor = isDark ? "#D1D5DB" : "#4B5563";

//     return (
//       <Pressable
//         onPress={() => openPlaylist(item)}
//         className="mb-4 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-[#1a1a1a]"
//       >
//         <View
//           className="w-full items-center justify-center bg-gray-200 dark:bg-gray-800"
//           style={{ aspectRatio: 5 / 3 }}
//         >
//           {item.previewImageUrl ? (
//             <Image
//               source={{ uri: item.previewImageUrl }}
//               className="h-full w-full"
//               resizeMode="cover"
//             />
//           ) : (
//             <Monitor
//               size={40}
//               color={isDark ? "#9CA3AF" : "#6B7280"}
//             />
//           )}
//         </View>

//         <View className="p-4">
//           <View className="flex-row items-center">
//             <View className="min-w-0 flex-1">
//               <Text
//                 numberOfLines={1}
//                 className="text-lg font-semibold text-gray-900 dark:text-white"
//               >
//                 {item.name}
//               </Text>

//               {item.friendlyId ? (
//                 <Text className="text-xs text-gray-400">
//                   ({item.friendlyId})
//                 </Text>
//               ) : null}

//               <Text className="mt-1 text-xs text-gray-500">
//                 Last seen: {timeAgo(item.updatedAt)}
//               </Text>
//             </View>

//             <View className="ml-2 items-center">
//               <Battery size={20} color={iconColor} />
//               <Text className="mt-1 text-xs text-gray-500">
//                 {item.battery ?? 0}
//               </Text>
//             </View>

//             <View className="ml-3 items-center">
//               <Wifi size={20} color={iconColor} />
//               <Text
//                 numberOfLines={1}
//                 className="mt-1 max-w-[65px] text-xs text-gray-500"
//               >
//                 {item.wifiSSID}
//               </Text>
//             </View>

//             <View className="ml-3 items-center">
//               <Signal size={20} color={iconColor} />
//               <Text className="mt-1 text-xs text-gray-500">
//                 {item.signalStrength ?? 0}
//               </Text>
//             </View>

//             <ChevronRight
//               size={20}
//               color="#9CA3AF"
//               style={{ marginLeft: 6 }}
//             />
//           </View>

//           <View className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-800">
//             <View className="flex-row items-center justify-between">
//               <View
//                 className={`rounded-full px-3 py-2 ${
//                   online
//                     ? "bg-green-100 dark:bg-green-900/40"
//                     : "bg-gray-100 dark:bg-gray-800"
//                 }`}
//               >
//                 <Text
//                   className={
//                     online
//                       ? "text-xs font-medium text-green-700 dark:text-green-400"
//                       : "text-xs font-medium text-gray-600 dark:text-gray-400"
//                   }
//                 >
//                   {online ? "Online" : "Offline"}
//                 </Text>
//               </View>

//               <View className="flex-row items-center">
//                 {!isSelectMode && (
//                   <TouchableOpacity
//                     onPress={(event) => {
//                       event.stopPropagation();
//                       openSettings(item);
//                     }}
//                     className="mr-2 rounded-lg border border-blue-500 p-2"
//                   >
//                     <Settings size={18} color="#3B82F6" />
//                   </TouchableOpacity>
//                 )}

//                 <TouchableOpacity
//                   onPress={(event) => {
//                     event.stopPropagation();
//                     setSelectedId(item.id);
//                     setShowDeleteModal(true);
//                   }}
//                   className="rounded-lg border border-gray-300 p-2 dark:border-gray-700"
//                 >
//                   <Trash2 size={18} color="#EF4444" />
//                 </TouchableOpacity>
//               </View>
//             </View>

//             <View className="mt-4 flex-row overflow-hidden rounded-lg border border-gray-300 dark:border-gray-700">
//               <Pressable
//                 disabled={busy}
//                 onPress={(event) => {
//                   event.stopPropagation();
//                   handleOrientationChange(item, "landscape");
//                 }}
//                 className={`flex-1 items-center justify-center py-3 ${
//                   orientation === "landscape"
//                     ? "bg-blue-600"
//                     : "bg-white dark:bg-[#252525]"
//                 }`}
//               >
//                 <Text
//                   className={`text-sm font-medium ${
//                     orientation === "landscape"
//                       ? "text-white"
//                       : "text-gray-600 dark:text-gray-300"
//                   }`}
//                 >
//                   Landscape
//                 </Text>
//               </Pressable>

//               <Pressable
//                 disabled={busy}
//                 onPress={(event) => {
//                   event.stopPropagation();
//                   handleOrientationChange(item, "portrait");
//                 }}
//                 className={`flex-1 items-center justify-center border-l border-gray-300 py-3 dark:border-gray-700 ${
//                   orientation === "portrait"
//                     ? "bg-blue-600"
//                     : "bg-white dark:bg-[#252525]"
//                 }`}
//               >
//                 <Text
//                   className={`text-sm font-medium ${
//                     orientation === "portrait"
//                       ? "text-white"
//                       : "text-gray-600 dark:text-gray-300"
//                   }`}
//                 >
//                   Portrait
//                 </Text>
//               </Pressable>
//             </View>

//             {hasMultipleGroups && !isSelectMode && (
//               <View className="mt-4">
//                 <Pressable
//                   disabled={isMoving}
//                   onPress={(event) => {
//                     event.stopPropagation();

//                     setExpandedMoveDeviceId(
//                       expandedMoveDeviceId === item.id ? null : item.id
//                     );
//                   }}
//                   className="flex-row items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-700 dark:bg-[#252525]"
//                 >
//                   <View className="flex-row items-center">
//                     <Folder size={17} color="#6B7280" />
//                     <Text className="ml-2 text-sm text-gray-700 dark:text-gray-300">
//                       Move to Group
//                     </Text>
//                   </View>

//                   {isMoving ? (
//                     <ActivityIndicator size="small" color="#2563EB" />
//                   ) : (
//                     <ChevronRight
//                       size={18}
//                       color="#9CA3AF"
//                       style={{
//                         transform: [
//                           {
//                             rotate:
//                               expandedMoveDeviceId === item.id
//                                 ? "90deg"
//                                 : "0deg",
//                           },
//                         ],
//                       }}
//                     />
//                   )}
//                 </Pressable>

//                 {expandedMoveDeviceId === item.id && (
//                   <View className="mt-2 overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#252525]">
//                     {availableGroups.length === 0 ? (
//                       <Text className="p-3 text-sm text-gray-500">
//                         No other groups available.
//                       </Text>
//                     ) : (
//                       availableGroups.map((group) => (
//                         <Pressable
//                           key={group.id}
//                           disabled={isMoving}
//                           onPress={(event) => {
//                             event.stopPropagation();
//                             moveDeviceToGroup(group.id, item.id);
//                           }}
//                           className="flex-row items-center border-b border-gray-100 px-3 py-3 dark:border-gray-700"
//                         >
//                           <Folder size={16} color="#2563EB" />
//                           <Text className="ml-2 text-sm text-gray-800 dark:text-gray-200">
//                             {group.name}
//                           </Text>
//                         </Pressable>
//                       ))
//                     )}
//                   </View>
//                 )}
//               </View>
//             )}
//           </View>
//         </View>
//       </Pressable>
//     );
//   };

//   // --------------------------------------------
//   // LOADING SCREEN
//   // --------------------------------------------

//   if (loading && frames.length === 0) {
//     return (
//       <AppLayout>
//         <View className="flex-1 items-center justify-center">
//           <ActivityIndicator size="large" color="#2563EB" />
//           <Text className="mt-3 text-gray-500">
//             Loading devices...
//           </Text>
//         </View>
//       </AppLayout>
//     );
//   }

//   // --------------------------------------------
//   // MAIN SCREEN
//   // --------------------------------------------

//   return (
//     <AppLayout>
//       <View className="px-4 pb-3 pt-4">
//         <Text className="text-2xl font-bold text-gray-900 dark:text-white">
//           {isSelectMode
//             ? "Select Frame"
//             : groupName || currentGroup?.name || "Devices"}
//         </Text>

//         <Text className="mt-1 text-sm text-gray-500">
//           Manage your connected devices
//         </Text>

//         {!isSelectMode && (
//           <View className="mt-4 flex-row flex-wrap items-center gap-2">
//             {showAddGroupButton && (
//               <Pressable
//                 onPress={() => setShowGroupPopup(true)}
//                 className="flex-row items-center justify-center rounded-lg border border-blue-500 px-3 py-2.5"
//               >
//                 <Plus size={16} color="#3B82F6" />
//                 <Text className="ml-2 text-sm font-semibold text-blue-500">
//                   Add Group
//                 </Text>
//               </Pressable>
//             )}

//             {showPlaylistButton && (
//               <>
//                 <Pressable
//                   onPress={openGroupPlaylist}
//                   className="flex-row items-center justify-center rounded-lg border border-blue-500 px-3 py-2.5"
//                 >
//                   <List size={16} color="#3B82F6" />
//                   <Text className="ml-2 text-sm font-semibold text-blue-500">
//                     Playlist
//                   </Text>
//                 </Pressable>

//                 <Pressable
//                   onPress={openAddPlaylist}
//                   className="flex-row items-center justify-center rounded-lg border border-blue-500 px-3 py-2.5"
//                 >
//                   <Plus size={16} color="#3B82F6" />
//                   <Text className="ml-2 text-sm font-semibold text-blue-500">
//                     Add Playlist
//                   </Text>
//                 </Pressable>
//               </>
//             )}

//             <Pressable
//               onPress={() => setShowAddPopup(true)}
//               className="flex-row items-center justify-center rounded-lg bg-blue-600 px-3 py-2.5"
//             >
//               <Plus size={16} color="#FFFFFF" />
//               <Text className="ml-2 text-sm font-semibold text-white">
//                 Add Device
//               </Text>
//             </Pressable>
//           </View>
//         )}

//         {selectedGroupId && (
//           <View className="mt-4 flex-row items-center rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
//             <Folder size={18} color="#2563EB" />
//             <Text className="ml-2 flex-1 font-medium text-blue-600 dark:text-blue-400">
//               {groupName || currentGroup?.name || "Selected Group"}
//             </Text>
//             <Text className="text-xs text-gray-500">
//               {currentGroup?.frameCount ?? frames.length} devices
//             </Text>
//           </View>
//         )}
//       </View>

//       <FlatList
//         data={frames}
//         renderItem={renderItem}
//         keyExtractor={(item) => String(item.id)}
//         contentContainerStyle={{
//           paddingHorizontal: 16,
//           paddingBottom: 120,
//           flexGrow: 1,
//         }}
//         showsVerticalScrollIndicator={false}
//         refreshing={loading}
//         onRefresh={fetchFrames}
//         ListEmptyComponent={
//           <View className="mt-20 items-center">
//             <Monitor size={50} color="#9CA3AF" />
//             <Text className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
//               No devices yet
//             </Text>
//             <Text className="mt-1 text-gray-500">
//               Add your first device.
//             </Text>
//           </View>
//         }
//       />

//       {meta && frames.length > 0 && (
//         <View className="absolute bottom-5 left-4 right-4 flex-row items-center justify-between rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#1a1a1a]">
//           <Pressable
//             disabled={!meta.hasPrevious}
//             onPress={() => setPage((p) => Math.max(1, p - 1))}
//             className={`rounded-lg px-4 py-2 ${
//               meta.hasPrevious
//                 ? "bg-gray-200 dark:bg-gray-800"
//                 : "bg-gray-100 dark:bg-gray-900"
//             }`}
//           >
//             <Text
//               className={
//                 meta.hasPrevious
//                   ? "text-gray-700 dark:text-gray-300"
//                   : "text-gray-400"
//               }
//             >
//               Previous
//             </Text>
//           </Pressable>

//           <Text className="text-gray-500">
//             Page {meta.page} of {meta.totalPages}
//           </Text>

//           <Pressable
//             disabled={!meta.hasNext}
//             onPress={() => setPage((p) => p + 1)}
//             className={`rounded-lg px-4 py-2 ${
//               meta.hasNext
//                 ? "bg-blue-600"
//                 : "bg-gray-100 dark:bg-gray-900"
//             }`}
//           >
//             <Text
//               className={
//                 meta.hasNext ? "text-white" : "text-gray-400"
//               }
//             >
//               Next
//             </Text>
//           </Pressable>
//         </View>
//       )}

//       {/* ADD DEVICE */}
//       <AddFrameModal
//         visible={showAddPopup}
//         onClose={() => setShowAddPopup(false)}
//         onAdded={async () => {
//           setShowAddPopup(false);
//           await fetchFrames();
//           await fetchGroups();
//         }}
//         hideGroupSelect={true}
//         groupId={selectedGroupId}
//       />

//       {/* ADD GROUP */}
//       <AddGroupModal
//         visible={showGroupPopup}
//         onClose={() => setShowGroupPopup(false)}
//         onCreated={async () => {
//           setShowGroupPopup(false);
//           await fetchGroups();
//           navigation.navigate("Groups");
//         }}
//       />

//       {/* DEVICE SETTINGS */}
//       {selectedDevice && (
//         <DeviceSettingsModal
//           visible={openSettingsModal}
//           device={selectedDevice}
//           onClose={() => {
//             setOpenSettingsModal(false);
//             setSelectedDevice(null);
//           }}
//           onSave={(updated: Frame) => {
//             setFrames((previous) =>
//               previous.map((frame) =>
//                 frame.id === updated.id
//                   ? { ...frame, ...updated }
//                   : frame
//               )
//             );

//             setOpenSettingsModal(false);
//             setSelectedDevice(null);
//           }}
//         />
//       )}

//       {/* DELETE */}
//       <DeleteModal
//         visible={showDeleteModal}
//         onCancel={() => {
//           setShowDeleteModal(false);
//           setSelectedId(null);
//         }}
//         onConfirm={async () => {
//           if (selectedId) {
//             await deleteDevice(selectedId);
//           }

//           setSelectedId(null);
//           setShowDeleteModal(false);
//         }}
//       />

//       {/* SELECT PLUGIN MODAL */}
//       <Modal
//         visible={showPluginModal}
//         transparent
//         animationType="slide"
//         onRequestClose={() => setShowPluginModal(false)}
//       >
//         <View className="flex-1 justify-end bg-black/50">
//           <View className="max-h-[75%] rounded-t-3xl bg-white p-5 dark:bg-[#1a1a1a]">
//             <View className="mb-4 flex-row items-center justify-between">
//               <Text className="text-lg font-bold text-gray-900 dark:text-white">
//                 Select Plugin
//               </Text>
//               <Pressable onPress={() => setShowPluginModal(false)}>
//                 <X size={22} color={isDark ? "#FFFFFF" : "#111827"} />
//               </Pressable>
//             </View>

//             {loadingPlugins ? (
//               <ActivityIndicator size="large" color="#2563EB" />
//             ) : (
//               <ScrollView>
//                 {plugins.length === 0 ? (
//                   <Text className="py-6 text-center text-gray-500">
//                     No plugins available.
//                   </Text>
//                 ) : (
//                   plugins.map((plugin) => (
//                     <Pressable
//                       key={plugin.pluginId}
//                       onPress={() => choosePlugin(plugin)}
//                       className="mb-2 flex-row items-center justify-between rounded-xl border border-gray-200 p-4 dark:border-gray-700"
//                     >
//                       <View className="flex-1">
//                         <Text className="font-semibold text-gray-900 dark:text-white">
//                           {plugin.pluginName}
//                         </Text>
//                       </View>
//                       <ChevronRight size={18} color="#9CA3AF" />
//                     </Pressable>
//                   ))
//                 )}
//               </ScrollView>
//             )}
//           </View>
//         </View>
//       </Modal>

//       {/* PLAYLIST ITEM MODAL */}
//       <Modal
//         visible={showPlaylistItemModal}
//         transparent
//         animationType="slide"
//         onRequestClose={() => setShowPlaylistItemModal(false)}
//       >
//         <View className="flex-1 justify-end bg-black/50">
//           <View className="rounded-t-3xl bg-white p-5 dark:bg-[#1a1a1a]">
//             <View className="mb-4 flex-row items-center justify-between">
//               <Text className="text-lg font-bold text-gray-900 dark:text-white">
//                 Add Playlist
//               </Text>
//               <Pressable
//                 onPress={() => setShowPlaylistItemModal(false)}
//               >
//                 <X size={22} color={isDark ? "#FFFFFF" : "#111827"} />
//               </Pressable>
//             </View>

//             <Text className="mb-2 text-sm text-gray-500">
//               Selected plugin
//             </Text>

//             <View className="mb-4 rounded-xl bg-gray-100 p-3 dark:bg-[#252525]">
//               <Text className="font-semibold text-gray-900 dark:text-white">
//                 {selectedPlugin?.pluginName ?? ""}
//               </Text>
//             </View>

//             <Text className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">
//               Playlist item name
//             </Text>

//             <TextInput
//               value={playlistItemName}
//               onChangeText={setPlaylistItemName}
//               placeholder="Enter playlist item name"
//               placeholderTextColor="#9CA3AF"
//               className="mb-5 rounded-xl border border-gray-300 px-4 py-3 text-gray-900 dark:border-gray-700 dark:bg-[#252525] dark:text-white"
//             />

//             <Pressable
//               disabled={savingPlaylist}
//               onPress={savePlaylistItem}
//               className="flex-row items-center justify-center rounded-xl bg-blue-600 py-3"
//             >
//               {savingPlaylist ? (
//                 <ActivityIndicator color="#FFFFFF" />
//               ) : (
//                 <>
//                   <Check size={18} color="#FFFFFF" />
//                   <Text className="ml-2 font-semibold text-white">
//                     Save Playlist
//                   </Text>
//                 </>
//               )}
//             </Pressable>
//           </View>
//         </View>
//       </Modal>
//     </AppLayout>
//   );
// }

import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Monitor,
  Trash2,
  Settings,
  Battery,
  Wifi,
  Signal,
  ChevronRight,
  Plus,
  Folder,
  List,
} from "lucide-react-native";
import { useColorScheme } from "nativewind";

import Text from "../components/AppText";
import api from "../lib/api";
import AppLayout from "./Layout";

import AddFrameModal from "../modal/AddFramemodal";
import AddGroupModal from "../modal/AddGroupModal";
import DeviceSettingsModal from "../modal/DeviceSettingsModal";
import DeleteModal from "../modal/DeleteModal";
import SelectPluginModal, { Plugin } from "../modal/SelectPluginModal";
import PlaylistItemModal from "../modal/PlaylistItemModal";

import { Frame } from "../types/Frame";

type Orientation = "portrait" | "landscape";

interface DeviceFrame extends Frame {
  orientation?: Orientation;
  width?: number;
  height?: number;
  modelNo?: string;
  friendlyId?: string;
  battery?: number;
  wifiSSID?: string;
  signalStrength?: number;
  previewImageUrl?: string;
  status?: "online" | "offline";
  updatedAt?: string;
}

interface RouteParams {
  groupId?: string;
  groupName?: string;
  groupCount?: number;
  roles?: string[];
  selectedPluginId?: string;
}

interface Group {
  id: string;
  name: string;
  description?: string;
  frameCount: number;
  isSystemDefault?: boolean;
}

interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

interface GroupsResponse {
  data: Group[];
  meta?: PageMeta;
}

function isDeviceOnline(updatedAt?: string) {
  if (!updatedAt) return false;

  const timestamp = new Date(updatedAt).getTime();

  if (Number.isNaN(timestamp)) return false;

  const diff = Date.now() - timestamp;

  return diff >= 0 && diff < 86400000;
}

function timeAgo(date?: string) {
  if (!date) return "Never";

  const diff = Date.now() - new Date(date).getTime();

  if (Number.isNaN(diff) || diff < 0) return "Never";

  const hours = Math.floor(diff / 3600000);

  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;

  return `${Math.floor(hours / 24)}d ago`;
}

const getDefaultOrientation = (
  width?: number,
  height?: number
): Orientation => {
  if (!width || !height) return "landscape";

  return width >= height ? "landscape" : "portrait";
};

const getOrientedDimensions = (
  width?: number,
  height?: number,
  orientation: Orientation = "landscape"
) => {
  const originalWidth = Number(width) || 800;
  const originalHeight = Number(height) || 480;

  const landscapeWidth = Math.max(originalWidth, originalHeight);
  const landscapeHeight = Math.min(originalWidth, originalHeight);

  return orientation === "portrait"
    ? { width: landscapeHeight, height: landscapeWidth }
    : { width: landscapeWidth, height: landscapeHeight };
};

export default function FramesScreen({ navigation, route }: any) {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  const params: RouteParams = route?.params || {};

  const selectedGroupId = params.groupId;
  const groupName = params.groupName;
  const selectedPluginId = params.selectedPluginId;

  // --------------------------------------------
  // STATE
  // --------------------------------------------

  const [frames, setFrames] = useState<DeviceFrame[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [totalGroups, setTotalGroups] = useState(0);
  const [currentGroup, setCurrentGroup] = useState<Group | null>(null);

  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PageMeta | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);

  const [showAddPopup, setShowAddPopup] = useState(false);
  const [showGroupPopup, setShowGroupPopup] = useState(false);

  const [selectedDevice, setSelectedDevice] = useState<Frame | null>(null);
  const [openSettingsModal, setOpenSettingsModal] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [updatingOrientationId, setUpdatingOrientationId] =
    useState<string | null>(null);

  const [expandedMoveDeviceId, setExpandedMoveDeviceId] =
    useState<string | null>(null);

  const [movingDeviceId, setMovingDeviceId] = useState<string | null>(null);

  // Add Playlist (same flow as web):
  // Add Playlist -> Select Plugin modal -> Playlist Item modal
  const [openSelectPluginModal, setOpenSelectPluginModal] = useState(false);
  const [openPlaylistModal, setOpenPlaylistModal] = useState(false);
  const [selectedPlugin, setSelectedPlugin] = useState<Plugin | null>(null);

  // --------------------------------------------
  // WEB-EQUIVALENT GROUP CONDITIONS
  // --------------------------------------------

  const hasMultipleGroups = totalGroups > 1;

  const isDefaultGroup = currentGroup?.isSystemDefault === true;

  // Web: default group + one group + admin
  const showAddGroupButton =
    isAdmin && isDefaultGroup && !hasMultipleGroups;

  // Web: non-default group + multiple groups
  const showPlaylistButton =
    !isDefaultGroup && hasMultipleGroups && !!selectedGroupId;

  // Web: Select mode
  const isSelectMode = Boolean(selectedPluginId);

  // --------------------------------------------
  // ADMIN CHECK
  // --------------------------------------------

  useEffect(() => {
    let active = true;

    const fetchAdmin = async () => {
      try {
        const res = await api.get("/auth/user/me");
        const user = res.data?.data ?? res.data;

        const admin =
          Array.isArray(user?.roles) &&
          user.roles.some((role: any) => {
            const name =
              typeof role === "string"
                ? role
                : role?.name ?? role?.roleName;

            return String(name ?? "").trim().toLowerCase() === "admin";
          });

        if (active) setIsAdmin(admin);
      } catch (error: any) {
        console.log(
          "Admin check failed:",
          error?.response?.data || error
        );

        if (active) setIsAdmin(false);
      }
    };

    fetchAdmin();

    return () => {
      active = false;
    };
  }, []);

  // --------------------------------------------
  // FETCH GROUPS
  // --------------------------------------------

  const fetchGroups = useCallback(async () => {
    try {
      const res = await api.get<GroupsResponse>("/frame-groups");

      const groupData = res.data?.data ?? [];

      const apiTotal = Number(res.data?.meta?.total);

      const actualTotal =
        Number.isFinite(apiTotal) && apiTotal >= 0
          ? apiTotal
          : groupData.length;

      setGroups(groupData);
      setTotalGroups(actualTotal);

      const found = selectedGroupId
        ? groupData.find(
            (group) => String(group.id) === String(selectedGroupId)
          )
        : groupData.find((group) => group.isSystemDefault === true);

      setCurrentGroup(found ?? null);

      console.log("MOBILE GROUP STATE", {
        selectedGroupId,
        isAdmin,
        totalGroups: actualTotal,
        currentGroup: found?.name,
        isDefaultGroup: found?.isSystemDefault,
      });
    } catch (error: any) {
      console.log(
        "Fetch groups error:",
        error?.response?.data || error
      );

      setGroups([]);
      setTotalGroups(0);
      setCurrentGroup(null);
    }
  }, [selectedGroupId, isAdmin]);

  // --------------------------------------------
  // FETCH FRAMES
  // --------------------------------------------

  const fetchFrames = useCallback(async () => {
    try {
      setLoading(true);

      const endpoint = selectedGroupId
        ? `/frame-groups/${selectedGroupId}/frames?page=${page}`
        : `/frames?page=${page}`;

      const res = await api.get(endpoint);
      const response = res.data;

      const data = Array.isArray(response)
        ? response
        : response?.data ?? [];

      setMeta(response?.meta ?? null);

      const formatted: DeviceFrame[] = data.map((f: any) => {
        const width =
          f.devices?.[0]?.displayInfo?.displayResolutionWidth;

        const height =
          f.devices?.[0]?.displayInfo?.displayResolutionHeight;

        const orientation: Orientation =
          f.orientation ?? getDefaultOrientation(width, height);

        return {
          id: f.id,
          name: f.name,
          timezone: f.timezone,
          isEnabled: f.isEnabled,
          updatedAt: f.updatedAt,

          previewImageUrl: f.CurrentPreviewImage
            ? `${f.CurrentPreviewImage}?t=${Date.now()}`
            : undefined,

          battery: f.telemetry?.battery
            ? Number(f.telemetry.battery)
            : 0,

          wifiSSID: f.telemetry?.wifiSSID ?? "Unknown",
          signalStrength: f.telemetry?.rssi ?? 0,
          sleepConfig: f.sleepConfig ?? null,

          status: isDeviceOnline(f.updatedAt) ? "online" : "offline",

          modelNo: f.devices?.[0]?.modelNo,
          width,
          height,
          friendlyId: f.devices?.[0]?.friendlyId,
          orientation,
        };
      });

      setFrames(formatted);
    } catch (error: any) {
      console.log(
        "Frames error:",
        error?.response?.data || error
      );

      setFrames([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [selectedGroupId, page]);

  // --------------------------------------------
  // EFFECTS
  // --------------------------------------------

  useEffect(() => {
    setPage(1);
  }, [selectedGroupId]);

  useEffect(() => {
    fetchFrames();
  }, [fetchFrames]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  // --------------------------------------------
  // ORIENTATION
  // --------------------------------------------

  const handleOrientationChange = async (
    device: DeviceFrame,
    orientation: Orientation
  ) => {
    if (device.orientation === orientation) return;

    try {
      setUpdatingOrientationId(device.id);

      await api.patch(`/frames/edit/${device.id}`, { orientation });

      setFrames((previous) =>
        previous.map((frame) =>
          frame.id === device.id ? { ...frame, orientation } : frame
        )
      );
    } catch (error: any) {
      console.log(
        "Orientation update error:",
        error?.response?.data || error
      );

      Alert.alert(
        "Error",
        error?.response?.data?.message ||
          "Failed to change device orientation."
      );
    } finally {
      setUpdatingOrientationId(null);
    }
  };

  // --------------------------------------------
  // DEVICE SETTINGS
  // --------------------------------------------

  const openSettings = async (device: DeviceFrame) => {
    try {
      const res = await api.get<Frame>(`/frames/${device.id}`);

      setSelectedDevice(res.data);
      setOpenSettingsModal(true);
    } catch (error: any) {
      console.log(
        "Settings error:",
        error?.response?.data || error
      );

      Alert.alert("Error", "Failed to load device settings.");
    }
  };

  // --------------------------------------------
  // DELETE DEVICE
  // --------------------------------------------

  const deleteDevice = async (frameId: string) => {
    try {
      await api.delete(`/frames/${frameId}`);

      setFrames((previous) =>
        previous.filter((frame) => String(frame.id) !== String(frameId))
      );

      await fetchGroups();
      Alert.alert("Success", "Device deleted successfully.");
    } catch (error: any) {
      console.log(
        "Delete device error:",
        error?.response?.data || error
      );

      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to delete device."
      );
    }
  };

  // --------------------------------------------
  // MOVE DEVICE TO GROUP
  // --------------------------------------------

  const moveDeviceToGroup = async (
    groupId: string,
    frameId: string
  ) => {
    try {
      setMovingDeviceId(frameId);

      await api.patch(`/frame-groups/${groupId}/frames/${frameId}`);

      setExpandedMoveDeviceId(null);

      await fetchFrames();
      await fetchGroups();

      Alert.alert("Success", "Device moved successfully.");
    } catch (error: any) {
      console.log(
        "Move device error:",
        error?.response?.data || error
      );

      Alert.alert(
        "Error",
        error?.response?.data?.message || "Failed to move device."
      );
    } finally {
      setMovingDeviceId(null);
    }
  };

  // --------------------------------------------
  // NAVIGATION
  // --------------------------------------------

  const openPlaylist = (device: DeviceFrame) => {
    const orientation =
      device.orientation ??
      getDefaultOrientation(device.width, device.height);

    const dimensions = getOrientedDimensions(
      device.width,
      device.height,
      orientation
    );

    navigation.navigate("PlayList", {
      id: device.id,
      selectedPluginId,
      deviceName: device.name,
      modelNo: device.modelNo,
      Modelno: device.modelNo,
      width: dimensions.width,
      height: dimensions.height,
      orientation,
    });
  };

  const openGroupPlaylist = () => {
    if (!selectedGroupId) {
      Alert.alert("Error", "Group not found.");
      return;
    }

    navigation.navigate("GroupPlaylist", {
      groupId: selectedGroupId,
      groupName: groupName || currentGroup?.name,
    });
  };

  // --------------------------------------------
  // ADD PLAYLIST (same flow as web)
  // --------------------------------------------

  const openAddPlaylist = () => {
    if (!selectedGroupId) {
      Alert.alert("Error", "Group not found.");
      return;
    }

    setOpenSelectPluginModal(true);
  };

  // Called by SelectPluginModal when the user taps "Add Plugin".
  const handlePluginSelected = (selected: Plugin[]) => {
    if (selected.length > 0) {
      setSelectedPlugin(selected[0]);
      setOpenSelectPluginModal(false);
      setOpenPlaylistModal(true);
    }
  };

  // --------------------------------------------
  // DEVICE CARD
  // --------------------------------------------

  const renderItem = ({ item }: { item: DeviceFrame }) => {
    const online = item.status === "online";

    const orientation =
      item.orientation ??
      getDefaultOrientation(item.width, item.height);

    const isUpdatingOrientation =
      updatingOrientationId === item.id;

    const isMoving = movingDeviceId === item.id;

    const busy = isUpdatingOrientation || isMoving;

    const availableGroups = groups.filter(
      (group) => String(group.id) !== String(selectedGroupId)
    );

    const iconColor = isDark ? "#D1D5DB" : "#4B5563";

    return (
      <Pressable
        onPress={() => openPlaylist(item)}
        className="mb-4 overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-[#1a1a1a]"
      >
        <View
          className="w-full items-center justify-center bg-gray-200 dark:bg-gray-800"
          style={{ aspectRatio: 5 / 3 }}
        >
          {item.previewImageUrl ? (
            <Image
              source={{ uri: item.previewImageUrl }}
              className="h-full w-full"
              resizeMode="cover"
            />
          ) : (
            <Monitor
              size={40}
              color={isDark ? "#9CA3AF" : "#6B7280"}
            />
          )}
        </View>

        <View className="p-4">
          <View className="flex-row items-center">
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="text-lg font-semibold text-gray-900 dark:text-white"
              >
                {item.name}
              </Text>

              {item.friendlyId ? (
                <Text className="text-xs text-gray-400">
                  ({item.friendlyId})
                </Text>
              ) : null}

              <Text className="mt-1 text-xs text-gray-500">
                Last seen: {timeAgo(item.updatedAt)}
              </Text>
            </View>

            <View className="ml-2 items-center">
              <Battery size={20} color={iconColor} />
              <Text className="mt-1 text-xs text-gray-500">
                {item.battery ?? 0}
              </Text>
            </View>

            <View className="ml-3 items-center">
              <Wifi size={20} color={iconColor} />
              <Text
                numberOfLines={1}
                className="mt-1 max-w-[65px] text-xs text-gray-500"
              >
                {item.wifiSSID}
              </Text>
            </View>

            <View className="ml-3 items-center">
              <Signal size={20} color={iconColor} />
              <Text className="mt-1 text-xs text-gray-500">
                {item.signalStrength ?? 0}
              </Text>
            </View>

            <ChevronRight
              size={20}
              color="#9CA3AF"
              style={{ marginLeft: 6 }}
            />
          </View>

          <View className="mt-4 border-t border-gray-200 pt-4 dark:border-gray-800">
            <View className="flex-row items-center justify-between">
              <View
                className={`rounded-full px-3 py-2 ${
                  online
                    ? "bg-green-100 dark:bg-green-900/40"
                    : "bg-gray-100 dark:bg-gray-800"
                }`}
              >
                <Text
                  className={
                    online
                      ? "text-xs font-medium text-green-700 dark:text-green-400"
                      : "text-xs font-medium text-gray-600 dark:text-gray-400"
                  }
                >
                  {online ? "Online" : "Offline"}
                </Text>
              </View>

              <View className="flex-row items-center">
                {!isSelectMode && (
                  <TouchableOpacity
                    onPress={(event) => {
                      event.stopPropagation();
                      openSettings(item);
                    }}
                    className="mr-2 rounded-lg border border-blue-500 p-2"
                  >
                    <Settings size={18} color="#3B82F6" />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={(event) => {
                    event.stopPropagation();
                    setSelectedId(item.id);
                    setShowDeleteModal(true);
                  }}
                  className="rounded-lg border border-gray-300 p-2 dark:border-gray-700"
                >
                  <Trash2 size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
            </View>

            <View className="mt-4 flex-row overflow-hidden rounded-lg border border-gray-300 dark:border-gray-700">
              <Pressable
                disabled={busy}
                onPress={(event) => {
                  event.stopPropagation();
                  handleOrientationChange(item, "landscape");
                }}
                className={`flex-1 items-center justify-center py-3 ${
                  orientation === "landscape"
                    ? "bg-blue-600"
                    : "bg-white dark:bg-[#252525]"
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    orientation === "landscape"
                      ? "text-white"
                      : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  Landscape
                </Text>
              </Pressable>

              <Pressable
                disabled={busy}
                onPress={(event) => {
                  event.stopPropagation();
                  handleOrientationChange(item, "portrait");
                }}
                className={`flex-1 items-center justify-center border-l border-gray-300 py-3 dark:border-gray-700 ${
                  orientation === "portrait"
                    ? "bg-blue-600"
                    : "bg-white dark:bg-[#252525]"
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    orientation === "portrait"
                      ? "text-white"
                      : "text-gray-600 dark:text-gray-300"
                  }`}
                >
                  Portrait
                </Text>
              </Pressable>
            </View>

            {hasMultipleGroups && !isSelectMode && (
              <View className="mt-4">
                <Pressable
                  disabled={isMoving}
                  onPress={(event) => {
                    event.stopPropagation();

                    setExpandedMoveDeviceId(
                      expandedMoveDeviceId === item.id ? null : item.id
                    );
                  }}
                  className="flex-row items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 dark:border-gray-700 dark:bg-[#252525]"
                >
                  <View className="flex-row items-center">
                    <Folder size={17} color="#6B7280" />
                    <Text className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Move to Group
                    </Text>
                  </View>

                  {isMoving ? (
                    <ActivityIndicator size="small" color="#2563EB" />
                  ) : (
                    <ChevronRight
                      size={18}
                      color="#9CA3AF"
                      style={{
                        transform: [
                          {
                            rotate:
                              expandedMoveDeviceId === item.id
                                ? "90deg"
                                : "0deg",
                          },
                        ],
                      }}
                    />
                  )}
                </Pressable>

                {expandedMoveDeviceId === item.id && (
                  <View className="mt-2 overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-[#252525]">
                    {availableGroups.length === 0 ? (
                      <Text className="p-3 text-sm text-gray-500">
                        No other groups available.
                      </Text>
                    ) : (
                      availableGroups.map((group) => (
                        <Pressable
                          key={group.id}
                          disabled={isMoving}
                          onPress={(event) => {
                            event.stopPropagation();
                            moveDeviceToGroup(group.id, item.id);
                          }}
                          className="flex-row items-center border-b border-gray-100 px-3 py-3 dark:border-gray-700"
                        >
                          <Folder size={16} color="#2563EB" />
                          <Text className="ml-2 text-sm text-gray-800 dark:text-gray-200">
                            {group.name}
                          </Text>
                        </Pressable>
                      ))
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </Pressable>
    );
  };

  // --------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------

  if (loading && frames.length === 0) {
    return (
      <AppLayout>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#2563EB" />
          <Text className="mt-3 text-gray-500">
            Loading devices...
          </Text>
        </View>
      </AppLayout>
    );
  }

  // --------------------------------------------
  // MAIN SCREEN
  // --------------------------------------------

  return (
    <AppLayout>
      <View className="px-4 pb-3 pt-4">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">
          {isSelectMode
            ? "Select Frame"
            : groupName || currentGroup?.name || "Devices"}
        </Text>

        <Text className="mt-1 text-sm text-gray-500">
          Manage your connected devices
        </Text>

        {!isSelectMode && (
          <View className="mt-4 flex-row flex-wrap items-center gap-2">
            {showAddGroupButton && (
              <Pressable
                onPress={() => setShowGroupPopup(true)}
                className="flex-row items-center justify-center rounded-lg border border-blue-500 px-3 py-2.5"
              >
                <Plus size={16} color="#3B82F6" />
                <Text className="ml-2 text-sm font-semibold text-blue-500">
                  Add Group
                </Text>
              </Pressable>
            )}

            {showPlaylistButton && (
              <>
                <Pressable
                  onPress={openGroupPlaylist}
                  className="flex-row items-center justify-center rounded-lg border border-blue-500 px-3 py-2.5"
                >
                  <List size={16} color="#3B82F6" />
                  <Text className="ml-2 text-sm font-semibold text-blue-500">
                    Playlist
                  </Text>
                </Pressable>

                <Pressable
                  onPress={openAddPlaylist}
                  className="flex-row items-center justify-center rounded-lg border border-blue-500 px-3 py-2.5"
                >
                  <Plus size={16} color="#3B82F6" />
                  <Text className="ml-2 text-sm font-semibold text-blue-500">
                    Add Playlist
                  </Text>
                </Pressable>
              </>
            )}

            <Pressable
              onPress={() => setShowAddPopup(true)}
              className="flex-row items-center justify-center rounded-lg bg-blue-600 px-3 py-2.5"
            >
              <Plus size={16} color="#FFFFFF" />
              <Text className="ml-2 text-sm font-semibold text-white">
                Add Device
              </Text>
            </Pressable>
          </View>
        )}

        {selectedGroupId && (
          <View className="mt-4 flex-row items-center rounded-xl bg-blue-50 px-4 py-3 dark:bg-blue-900/20">
            <Folder size={18} color="#2563EB" />
            <Text className="ml-2 flex-1 font-medium text-blue-600 dark:text-blue-400">
              {groupName || currentGroup?.name || "Selected Group"}
            </Text>
            <Text className="text-xs text-gray-500">
              {currentGroup?.frameCount ?? frames.length} devices
            </Text>
          </View>
        )}
      </View>

      <FlatList
        data={frames}
        renderItem={renderItem}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 120,
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
        refreshing={loading}
        onRefresh={fetchFrames}
        ListEmptyComponent={
          <View className="mt-20 items-center">
            <Monitor size={50} color="#9CA3AF" />
            <Text className="mt-4 text-lg font-semibold text-gray-700 dark:text-gray-300">
              No devices yet
            </Text>
            <Text className="mt-1 text-gray-500">
              Add your first device.
            </Text>
          </View>
        }
      />

      {meta && frames.length > 0 && (
        <View className="absolute bottom-5 left-4 right-4 flex-row items-center justify-between rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#1a1a1a]">
          <Pressable
            disabled={!meta.hasPrevious}
            onPress={() => setPage((p) => Math.max(1, p - 1))}
            className={`rounded-lg px-4 py-2 ${
              meta.hasPrevious
                ? "bg-gray-200 dark:bg-gray-800"
                : "bg-gray-100 dark:bg-gray-900"
            }`}
          >
            <Text
              className={
                meta.hasPrevious
                  ? "text-gray-700 dark:text-gray-300"
                  : "text-gray-400"
              }
            >
              Previous
            </Text>
          </Pressable>

          <Text className="text-gray-500">
            Page {meta.page} of {meta.totalPages}
          </Text>

          <Pressable
            disabled={!meta.hasNext}
            onPress={() => setPage((p) => p + 1)}
            className={`rounded-lg px-4 py-2 ${
              meta.hasNext
                ? "bg-blue-600"
                : "bg-gray-100 dark:bg-gray-900"
            }`}
          >
            <Text
              className={
                meta.hasNext ? "text-white" : "text-gray-400"
              }
            >
              Next
            </Text>
          </Pressable>
        </View>
      )}

      {/* ADD DEVICE */}
      <AddFrameModal
        visible={showAddPopup}
        onClose={() => setShowAddPopup(false)}
        onAdded={async () => {
          setShowAddPopup(false);
          await fetchFrames();
          await fetchGroups();
        }}
        hideGroupSelect={true}
        groupId={selectedGroupId}
      />

      {/* ADD GROUP */}
      <AddGroupModal
        visible={showGroupPopup}
        onClose={() => setShowGroupPopup(false)}
        onCreated={async () => {
          setShowGroupPopup(false);
          await fetchGroups();
          navigation.navigate("Groups");
        }}
      />

      {/* DEVICE SETTINGS */}
      {selectedDevice && (
        <DeviceSettingsModal
          visible={openSettingsModal}
          device={selectedDevice}
          onClose={() => {
            setOpenSettingsModal(false);
            setSelectedDevice(null);
          }}
          onSave={(updated: Frame) => {
            setFrames((previous) =>
              previous.map((frame) =>
                frame.id === updated.id
                  ? { ...frame, ...updated }
                  : frame
              )
            );

            setOpenSettingsModal(false);
            setSelectedDevice(null);
          }}
        />
      )}

      {/* DELETE */}
      <DeleteModal
        visible={showDeleteModal}
        onCancel={() => {
          setShowDeleteModal(false);
          setSelectedId(null);
        }}
        onConfirm={async () => {
          if (selectedId) {
            await deleteDevice(selectedId);
          }

          setSelectedId(null);
          setShowDeleteModal(false);
        }}
      />

      {/* SELECT PLUGIN */}
      <SelectPluginModal
        open={openSelectPluginModal}
        onClose={() => setOpenSelectPluginModal(false)}
        onSelect={handlePluginSelected}
      />

      {/* ADD TO PLAYLIST (group playlist) */}
      {selectedPlugin && selectedGroupId && (
        <PlaylistItemModal
          open={openPlaylistModal}
          onClose={() => setOpenPlaylistModal(false)}
          frameId={selectedGroupId}
          pluginId={selectedPlugin.pluginId}
          pluginName={selectedPlugin.pluginName}
          selectedItem={null}
          onSaved={() => {}}
          isGroup={true}
        />
      )}
    </AppLayout>
  );
}