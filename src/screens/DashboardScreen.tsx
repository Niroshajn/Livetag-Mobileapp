// import React, { useCallback, useEffect, useState } from "react";
// import {
//   View,
//   ScrollView,
//   TouchableOpacity,
//   ActivityIndicator,
//   RefreshControl,
//   useWindowDimensions,
// } from "react-native";
// import { useNavigation } from "@react-navigation/native";
// import { useSafeAreaInsets } from "react-native-safe-area-context";
// import {
//   Monitor,
//   Wifi,
//   WifiOff,
//   Activity,
//   Server,
//   ChevronRight,
// } from "lucide-react-native";
// import AppLayout from "./Layout";
// import Text from "../components/AppText";
// import api from "../lib/api";

// /* ================= TYPES ================= */

// interface Device {
//   id: string;
//   name: string;
//   updatedAt: string;
//   friendlyId?: string;
//   groupId?: string;
//   groupName?: string;
//   status?: "online" | "offline";
//   telemetry?: {
//     battery?: string;
//     rssi?: string;
//     wifiSSID?: string;
//   };
// }

// interface Plugin {
//   pluginId: number;
//   pluginName: string;
//   pluginIsEnabled: boolean;
//   pluginConfig: any[];
// }

// interface User {
//   id: string;
//   name: string;
//   email?: string;
//   roles?: (
//     | string
//     | {
//         id?: string;
//         name?: string;
//         roleName?: string;
//       }
//   )[];
// }

// /* ================= HELPERS (outside component) ================= */

// // Same logic as WEB: online if updated within the last 24 hours.
// const isDeviceOnline = (updatedAt?: string) => {
//   if (!updatedAt) return false;

//   const diffMs = Date.now() - new Date(updatedAt).getTime();

//   if (Number.isNaN(diffMs)) return false;

//   return diffMs / (1000 * 60 * 60) < 24;
// };

// const timeAgo = (date?: string) => {
//   if (!date) return "Never";

//   const diffMs = Date.now() - new Date(date).getTime();

//   if (Number.isNaN(diffMs) || diffMs < 0) return "Unknown";

//   const hours = Math.floor(diffMs / (1000 * 60 * 60));

//   if (hours < 1) return "Just now";
//   if (hours < 24) return `${hours}h ago`;

//   return `${Math.floor(hours / 24)}d ago`;
// };

// const getGreeting = () => {
//   const hour = new Date().getHours();

//   if (hour < 12) return "Good morning";
//   if (hour < 18) return "Good afternoon";

//   return "Good evening";
// };

// /* ================= REUSABLE COMPONENTS (outside component) ================= */

// // One cell of the responsive stats grid.
// // `columns` decides the width: 2 columns on phones, 4 on tablets.
// function StatCard({
//   title,
//   value,
//   icon: Icon,
//   columns,
// }: {
//   title: string;
//   value: string | number;
//   icon: any;
//   columns: number;
// }) {
//   return (
//     <View style={{ width: `${100 / columns}%`, padding: 6 }}>
//       <View className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#1a1a1a]">
//         <View className="flex-row items-center justify-between">
//           <Text
//             className="mr-2 flex-1 text-sm text-gray-5
//             00 dark:text-gray-400"
//             numberOfLines={1}
//           >
//             {title}
//           </Text>

//           <Icon size={17} color="#6b7280" />
//         </View>

//         <Text
//           className="mt-1 text-xl font-bold text-gray-900 dark:text-white"
//           numberOfLines={1}
//         >
//           {value}
//         </Text>
//       </View>
//     </View>
//   );
// }

// function SectionHeader({
//   title,
//   onPress,
//   actionText = "View all",
// }: {
//   title: string;
//   onPress?: () => void;
//   actionText?: string;
// }) {
//   return (
//     <View className="mb-4 flex-row items-center justify-between">
//       <Text
//         className="mr-2 flex-1 text-lg font-semibold text-gray-900 dark:text-white"
//         numberOfLines={1}
//       >
//         {title}
//       </Text>

//       {onPress && (
//         <TouchableOpacity
//           onPress={onPress}
//           className="flex-row items-center"
//           hitSlop={8}
//         >
//           <Text className="text-sm text-blue-600 dark:text-blue-400">
//             {actionText}
//           </Text>
//           <ChevronRight size={16} color="#3b82f6" />
//         </TouchableOpacity>
//       )}
//     </View>
//   );
// }

// function DeviceItem({
//   device,
//   online,
//   onPress,
// }: {
//   device: Device;
//   online: boolean;
//   onPress: () => void;
// }) {
//   return (
//     <TouchableOpacity
//       onPress={onPress}
//       activeOpacity={0.8}
//       className="mb-2 flex-row items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-[#252525]"
//     >
//       <View className="mr-2 min-w-0 flex-1 flex-row items-center">
//         <View
//           className={`mr-3 h-2.5 w-2.5 rounded-full ${
//             online ? "bg-green-500" : "bg-gray-400"
//           }`}
//         />

//         <View className="min-w-0 flex-1">
//           <Text
//             className="text-sm font-medium text-gray-900 dark:text-white"
//             numberOfLines={1}
//           >
//             {device.name}
//           </Text>

//           <Text
//             className="mt-1 text-xs text-gray-500 dark:text-gray-400"
//             numberOfLines={1}
//           >
//             Last seen: {timeAgo(device.updatedAt)}
//           </Text>

//           {!!device.friendlyId && (
//             <Text
//               className="mt-1 text-xs text-gray-500 dark:text-gray-400"
//               numberOfLines={1}
//             >
//               {device.friendlyId}
//             </Text>
//           )}
//         </View>
//       </View>

//       <View
//         style={{ flexShrink: 0 }}
//         className={`rounded-full px-2.5 py-1 ${
//           online
//             ? "bg-green-100 dark:bg-green-950"
//             : "bg-gray-200 dark:bg-gray-700"
//         }`}
//       >
//         <Text
//           className={`text-xs font-medium ${
//             online
//               ? "text-green-700 dark:text-green-400"
//               : "text-gray-600 dark:text-gray-300"
//           }`}
//         >
//           {online ? "Online" : "Offline"}
//         </Text>
//       </View>
//     </TouchableOpacity>
//   );
// }

// /* ================= SCREEN ================= */

// export default function DashboardScreen() {
//   const navigation = useNavigation<any>();
//   const insets = useSafeAreaInsets();
//   const { width } = useWindowDimensions();

//   // Responsive values
//   const isTablet = width >= 768;
//   const isNarrow = width < 360; // small phones
//   const statColumns = isTablet ? 4 : 2;
//   const horizontalPadding = isTablet ? 24 : isNarrow ? 10 : 14;

//   const [user, setUser] = useState<User | null>(null);
//   const [devices, setDevices] = useState<Device[]>([]);
//   const [plugins, setPlugins] = useState<Plugin[]>([]);

//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [pluginsLoading, setPluginsLoading] = useState(true);

//   // Fetch dashboard data
//   const fetchDashboard = useCallback(async () => {
//     try {
//       const [userResponse, deviceResponse, pluginResponse] =
//         await Promise.allSettled([
//           api.get("/auth/user/me"),
//           api.get("/frames"),
//           api.get("/plugin/me"),
//         ]);

//       // User
//       if (userResponse.status === "fulfilled") {
//         const responseData = userResponse.value.data;

//         setUser(responseData?.data ?? responseData);
//       }

//       // Devices
//       if (deviceResponse.status === "fulfilled") {
//         const responseData = deviceResponse.value.data;

//         const deviceList: Device[] =
//           responseData?.data ?? responseData ?? [];

//         setDevices(
//           deviceList.map((device) => ({
//             ...device,
//             status: isDeviceOnline(device.updatedAt)
//               ? ("online" as const)
//               : ("offline" as const),
//           }))
//         );
//       } else {
//         setDevices([]);
//       }

//       // Plugins
//       if (pluginResponse.status === "fulfilled") {
//         const responseData = pluginResponse.value.data;

//         setPlugins(responseData?.data ?? responseData ?? []);
//       } else {
//         setPlugins([]);
//       }
//     } catch (error) {
//       console.error("Dashboard loading error:", error);
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//       setPluginsLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     fetchDashboard();
//   }, [fetchDashboard]);

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchDashboard();
//   };

//   // Device counts
//   const onlineDevices = devices.filter(
//     (device) => device.status === "online"
//   );

//   const offlineDevices = devices.filter(
//     (device) => device.status === "offline"
//   );

//   const totalDevices = devices.length;

//   const isAdmin =
//     Array.isArray(user?.roles) &&
//     user.roles.some((role) => {
//       const roleName =
//         typeof role === "string" ? role : role?.name ?? role?.roleName;

//       return (
//         typeof roleName === "string" &&
//         roleName.trim().toLowerCase() === "admin"
//       );
//     });


// const goToFrames = (device?: Device) => {
//   if (device?.groupId) {
//     navigation.navigate("Frame", {
//       groupId: device.groupId,
//       groupName: device.groupName ?? "Devices",
//     });
//     return;
//   }

//   navigation.navigate("Groups");
// };


//   if (loading) {
//     return (
//       <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-black">
//         <ActivityIndicator size="large" color="#6366f1" />
//         <Text className="mt-3 text-gray-500 dark:text-gray-400">
//           Loading dashboard...
//         </Text>
//       </View>
//     );
//   }

//   /* ---------- MAIN ---------- */

//   return (
//     <AppLayout>
//       <View className="flex-1 bg-white dark:bg-black">
//         <ScrollView
//           className="flex-1"
//           showsVerticalScrollIndicator={false}
//           contentContainerStyle={{
//             paddingHorizontal: horizontalPadding,
//             paddingTop: 16,
//             paddingBottom: 30 + insets.bottom,
//             // Keep content centered and readable on tablets / foldables
//             width: "100%",
//             maxWidth: 900,
//             alignSelf: "center",
//           }}
//           refreshControl={
//             <RefreshControl
//               refreshing={refreshing}
//               onRefresh={onRefresh}
//               tintColor="#6366f1"
//             />
//           }
//         >
//           {/* HEADER */}

//           <View className="mb-5 flex-row flex-wrap items-end justify-between">
//             <View className="mb-2 min-w-[200px] flex-1 pr-2">
//               <Text className="text-xl font-bold text-gray-900 dark:text-white">
//                 {getGreeting()},
//               </Text>

//               <Text
//                 className="text-xl font-bold text-gray-900 dark:text-white"
//                 numberOfLines={1}
//               >
//                 {user?.name || "User"}
//               </Text>

//               <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
//                 Here's an overview of your LIVETAG system
//               </Text>
//             </View>

//             {/* ADMIN BUTTONS - wrap under the greeting on narrow screens */}

//             {isAdmin && (
//               <View className="mb-2 flex-row items-center gap-2">
//                 <TouchableOpacity
//                   onPress={() => navigation.navigate("CreateUser")}
//                   activeOpacity={0.7}
//                   className="rounded-lg border border-blue-500 px-3 py-2"
//                 >
//                   <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400">
//                     Add User
//                   </Text>
//                 </TouchableOpacity>

//                 <TouchableOpacity
//                   onPress={() => navigation.navigate("UserManagement")}
//                   activeOpacity={0.7}
//                   className="rounded-lg border border-blue-500 px-3 py-2"
//                 >
//                   <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400">
//                     Users
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             )}
//           </View>

//           {/* STATISTICS - 2 columns on phones, 4 on tablets */}

//           <View style={{ flexDirection: "row", flexWrap: "wrap", margin: -6 }}>
//             <StatCard
//               title="Total Devices"
//               value={totalDevices}
//               icon={Monitor}
//               columns={statColumns}
//             />

//             <StatCard
//               title="Online Devices"
//               value={onlineDevices.length}
//               icon={Wifi}
//               columns={statColumns}
//             />

//             <StatCard
//               title="Offline Devices"
//               value={offlineDevices.length}
//               icon={WifiOff}
//               columns={statColumns}
//             />

//             <StatCard
//               title="System Status"
//               value="Active"
//               icon={Activity}
//               columns={statColumns}
//             />
//           </View>

//           {/* DEVICE STATUS */}

//           <View className="mt-4 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#1a1a1a]">
//             <SectionHeader title="Device Status" onPress={goToFrames} />

//             {devices.length === 0 ? (
//               <View className="items-center py-6">
//                 <Monitor size={38} color="#9ca3af" />

//                 <Text className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
//                   No devices registered yet
//                 </Text>

//                 <TouchableOpacity
//   onPress={() => navigation.navigate("GroupDevices")}
//   className="mt-3"
// >
//   <Text className="text-sm text-blue-600 dark:text-blue-400">
//     Add your first device
//   </Text>
// </TouchableOpacity>
//               </View>
//             ) : (
//               <>
//                 {/* ONLINE DEVICES */}

//                 {onlineDevices.length > 0 && (
//                   <View className="mb-3">
//                     <Text className="mb-2 text-sm text-gray-500 dark:text-gray-400">
//                       Online
//                     </Text>

//                     {onlineDevices.map((device) => (
//                       <DeviceItem
//                         key={device.id}
//                         device={device}
//                         online={true}
//                         onPress={goToFrames}
//                       />
//                     ))}
//                   </View>
//                 )}

//                 {/* OFFLINE DEVICES */}

//                 {offlineDevices.length > 0 && (
//                   <View>
//                     <Text className="mb-2 text-sm text-gray-500 dark:text-gray-400">
//                       Offline
//                     </Text>

//                     {offlineDevices.slice(0, 5).map((device) => (
//                       <DeviceItem
//                         key={device.id}
//                         device={device}
//                         online={false}
//                         onPress={goToFrames}
//                       />
//                     ))}

//                     {offlineDevices.length > 5 && (
//                      <TouchableOpacity
//   onPress={() => navigation.navigate("GroupDevices")}
//   className="py-3"
// >
//   <Text className="text-center text-sm text-blue-600 dark:text-blue-400">
//     +{offlineDevices.length - 5} more devices
//   </Text>
// </TouchableOpacity>
//                     )}
//                   </View>
//                 )}
//               </>
//             )}
//           </View>

//           {/* SYSTEM INFORMATION */}

//           <View className="mt-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#1a1a1a]">
//             <View className="mb-4 flex-row items-center">
//               <Server size={19} color="#9ca3af" />

//               <Text className="ml-3 text-base font-semibold text-gray-900 dark:text-white">
//                 System Information
//               </Text>
//             </View>

//             <View className="mb-4">
//               <Text className="text-sm text-gray-500 dark:text-gray-400">
//                 Host URL
//               </Text>

//               <Text
//                 className="mt-1 text-sm text-gray-900 dark:text-white"
//                 selectable
//               >
//                 {api.defaults.baseURL || "Not configured"}
//               </Text>
//             </View>

//             <View className="flex-row">
//               <View className="flex-1">
//                 <Text className="text-sm text-gray-500 dark:text-gray-400">
//                   Total Devices
//                 </Text>

//                 <Text className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
//                   {totalDevices}
//                 </Text>
//               </View>

//               <View className="flex-1">
//                 <Text className="text-sm text-gray-500 dark:text-gray-400">
//                   Online
//                 </Text>

//                 <Text className="mt-1 text-lg font-semibold text-green-600 dark:text-green-500">
//                   {onlineDevices.length}
//                 </Text>
//               </View>

//               <View className="flex-1">
//                 <Text className="text-sm text-gray-500 dark:text-gray-400">
//                   Offline
//                 </Text>

//                 <Text className="mt-1 text-lg font-semibold text-gray-500 dark:text-gray-400">
//                   {offlineDevices.length}
//                 </Text>
//               </View>
//             </View>
//           </View>

//           {/* MY APPS */}

//           <View className="mb-4 mt-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#1a1a1a]">
//             <SectionHeader
//               title="My Apps"
//               onPress={() => navigation.navigate("Apps")}
//             />

//             {pluginsLoading ? (
//               <ActivityIndicator color="#6366f1" />
//             ) : plugins.length === 0 ? (
//               <Text className="py-3 text-sm text-gray-500 dark:text-gray-400">
//                 No apps installed.
//               </Text>
//             ) : (
//               plugins.map((plugin) => (
//                 <TouchableOpacity
//                   key={plugin.pluginId}
//                   onPress={() =>
//                     navigation.navigate("PreviewPage", {
//                       pluginId: plugin.pluginId,
//                       pluginName: plugin.pluginName,
//                     })
//                   }
//                   activeOpacity={0.8}
//                   className="mb-2 flex-row items-center justify-between rounded-lg bg-gray-100 p-3 dark:bg-[#252525]"
//                 >
//                   <View className="mr-3 min-w-0 flex-1">
//                     <Text
//                       className="text-sm font-medium text-gray-900 dark:text-white"
//                       numberOfLines={1}
//                     >
//                       {plugin.pluginName}
//                     </Text>
//                   </View>

//                   <Text
//                     className={`text-xs ${
//                       plugin.pluginIsEnabled
//                         ? "text-green-600 dark:text-green-400"
//                         : "text-gray-500 dark:text-gray-400"
//                     }`}
//                   >
//                     {plugin.pluginIsEnabled ? "Enabled" : "Disabled"}
//                   </Text>

//                   <ChevronRight
//                     size={17}
//                     color="#9ca3af"
//                     style={{ marginLeft: 8 }}
//                   />
//                 </TouchableOpacity>
//               ))
//             )}
//           </View>
//         </ScrollView>
//       </View>
//     </AppLayout>
//   );
// }


import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Monitor,
  Wifi,
  WifiOff,
  Activity,
  Server,
  ChevronRight,
} from "lucide-react-native";

import AppLayout from "./Layout";
import Text from "../components/AppText";
import api from "../lib/api";

/* ================= TYPES ================= */

interface Device {
  id: string;
  name: string;
  updatedAt: string;
  friendlyId?: string;
  groupId?: string;
  groupName?: string;
  group?: {
    id?: string;
    name?: string;
  };
  status?: "online" | "offline";
  telemetry?: {
    battery?: string;
    rssi?: string;
    wifiSSID?: string;
  };
}

interface Plugin {
  pluginId: number;
  pluginName: string;
  pluginIsEnabled: boolean;
  pluginConfig: any[];
}

interface User {
  id: string;
  name: string;
  email?: string;
  roles?: (
    | string
    | {
        id?: string;
        name?: string;
        roleName?: string;
      }
  )[];
}

/* ================= HELPERS ================= */

const isDeviceOnline = (updatedAt?: string) => {
  if (!updatedAt) return false;

  const diffMs = Date.now() - new Date(updatedAt).getTime();

  if (Number.isNaN(diffMs) || diffMs < 0) return false;

  return diffMs / (1000 * 60 * 60) < 24;
};

const timeAgo = (date?: string) => {
  if (!date) return "Never";

  const diffMs = Date.now() - new Date(date).getTime();

  if (Number.isNaN(diffMs) || diffMs < 0) return "Unknown";

  const hours = Math.floor(diffMs / (1000 * 60 * 60));

  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;

  return `${Math.floor(hours / 24)}d ago`;
};

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";

  return "Good evening";
};

const getDeviceList = (response: any): Device[] => {
  const data = response?.data ?? response;

  if (Array.isArray(data)) return data;

  if (Array.isArray(data?.frames)) return data.frames;
  if (Array.isArray(data?.devices)) return data.devices;

  return [];
};

/* ================= STAT CARD ================= */

function StatCard({
  title,
  value,
  icon: Icon,
  columns,
}: {
  title: string;
  value: string | number;
  icon: any;
  columns: number;
}) {
  return (
    <View style={{ width: `${100 / columns}%`, padding: 6 }}>
      <View className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#1a1a1a]">
        <View className="flex-row items-center justify-between">
          <Text
            className="mr-2 flex-1 text-sm text-gray-500 dark:text-gray-400"
            numberOfLines={1}
          >
            {title}
          </Text>

          <Icon size={17} color="#6b7280" />
        </View>

        <Text className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
          {value}
        </Text>
      </View>
    </View>
  );
}

/* ================= SECTION HEADER ================= */

function SectionHeader({
  title,
  onPress,
  actionText = "View all",
}: {
  title: string;
  onPress?: () => void;
  actionText?: string;
}) {
  return (
    <View className="mb-4 flex-row items-center justify-between">
      <Text className="mr-2 flex-1 text-lg font-semibold text-gray-900 dark:text-white">
        {title}
      </Text>

      {onPress && (
        <TouchableOpacity
          onPress={onPress}
          className="flex-row items-center"
          hitSlop={8}
        >
          <Text className="text-sm text-blue-600 dark:text-blue-400">
            {actionText}
          </Text>

          <ChevronRight size={16} color="#3b82f6" />
        </TouchableOpacity>
      )}
    </View>
  );
}

/* ================= DEVICE ITEM ================= */

function DeviceItem({
  device,
  online,
  onPress,
}: {
  device: Device;
  online: boolean;
  onPress: (device: Device) => void;
}) {
  return (
    <TouchableOpacity
      onPress={() => onPress(device)}
      activeOpacity={0.8}
      className="mb-2 flex-row items-center justify-between rounded-lg bg-gray-50 p-3 dark:bg-[#252525]"
    >
      <View className="mr-2 min-w-0 flex-1 flex-row items-center">
        <View
          className={`mr-3 h-2.5 w-2.5 rounded-full ${
            online ? "bg-green-500" : "bg-gray-400"
          }`}
        />

        <View className="min-w-0 flex-1">
          <Text
            className="text-sm font-medium text-gray-900 dark:text-white"
            numberOfLines={1}
          >
            {device.name || "Unnamed device"}
          </Text>

          <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Last seen: {timeAgo(device.updatedAt)}
          </Text>

          {!!device.friendlyId && (
            <Text className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {device.friendlyId}
            </Text>
          )}

          {!!(device.groupName || device.group?.name) && (
            <Text className="mt-1 text-xs text-blue-600 dark:text-blue-400">
              Group: {device.groupName || device.group?.name}
            </Text>
          )}
        </View>
      </View>

      <View
        className={`rounded-full px-2.5 py-1 ${
          online
            ? "bg-green-100 dark:bg-green-950"
            : "bg-gray-200 dark:bg-gray-700"
        }`}
      >
        <Text
          className={`text-xs font-medium ${
            online
              ? "text-green-700 dark:text-green-400"
              : "text-gray-600 dark:text-gray-300"
          }`}
        >
          {online ? "Online" : "Offline"}
        </Text>
      </View>

      <ChevronRight
        size={17}
        color="#9ca3af"
        style={{ marginLeft: 8 }}
      />
    </TouchableOpacity>
  );
}

/* ================= DASHBOARD SCREEN ================= */

export default function DashboardScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const isTablet = width >= 768;
  const isNarrow = width < 360;

  const statColumns = isTablet ? 4 : 2;
  const horizontalPadding = isTablet ? 24 : isNarrow ? 10 : 14;

  const [user, setUser] = useState<User | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [plugins, setPlugins] = useState<Plugin[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pluginsLoading, setPluginsLoading] = useState(true);

  /* ================= FETCH DASHBOARD ================= */

  const fetchDashboard = useCallback(async () => {
    try {
      const [userResponse, deviceResponse, pluginResponse] =
        await Promise.allSettled([
          api.get("/auth/user/me"),
          api.get("/frames"),
          api.get("/plugin/me"),
        ]);

      // USER
      if (userResponse.status === "fulfilled") {
        const responseData = userResponse.value.data;
        setUser(responseData?.data ?? responseData);
      } else {
        console.error("User API error:", userResponse.reason);
      }

      // DEVICES
      if (deviceResponse.status === "fulfilled") {
        const deviceList = getDeviceList(deviceResponse.value.data);

        console.log("DASHBOARD DEVICES:", deviceList);

        const formattedDevices = deviceList.map((device) => ({
          ...device,

          // Support both direct and nested group data.
          groupId: device.groupId ?? device.group?.id,
          groupName: device.groupName ?? device.group?.name,

          status: isDeviceOnline(device.updatedAt)
            ? ("online" as const)
            : ("offline" as const),
        }));

        setDevices(formattedDevices);
      } else {
        console.error("Device API error:", deviceResponse.reason);
        setDevices([]);
      }

      // PLUGINS
      if (pluginResponse.status === "fulfilled") {
        const responseData = pluginResponse.value.data;

        const pluginList = responseData?.data ?? responseData;

        setPlugins(Array.isArray(pluginList) ? pluginList : []);
      } else {
        console.error("Plugin API error:", pluginResponse.reason);
        setPlugins([]);
      }
    } catch (error) {
      console.error("Dashboard loading error:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setPluginsLoading(false);
    }
  }, []);

  /* ================= EFFECT ================= */

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  /* ================= REFRESH ================= */

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboard();
  }, [fetchDashboard]);

  /* ================= NAVIGATION ================= */

  // Clicking an individual device opens its corresponding group in Frame.
  const goToFrames = useCallback(
    (device: Device) => {
      const groupId = device.groupId ?? device.group?.id;
      const groupName =
        device.groupName ?? device.group?.name ?? "Devices";

      console.log("SELECTED DEVICE:", device);
      console.log("SELECTED GROUP ID:", groupId);
      console.log("SELECTED GROUP NAME:", groupName);

      if (!groupId) {
        console.warn(
          "This device does not have a groupId. Check the /frames API response.",
          device
        );

        navigation.navigate("Groups");
        return;
      }

      navigation.navigate("Frame", {
        groupId,
        groupName,
        groupCount: 1,
      });
    },
    [navigation]
  );

  // View all / Add first device opens the Groups screen.
  const goToGroups = useCallback(() => {
    navigation.navigate("Groups");
  }, [navigation]);

  /* ================= DEVICE COUNTS ================= */

  const onlineDevices = devices.filter(
    (device) => device.status === "online"
  );

  const offlineDevices = devices.filter(
    (device) => device.status === "offline"
  );

  const totalDevices = devices.length;

  /* ================= ADMIN CHECK ================= */

  const isAdmin =
    Array.isArray(user?.roles) &&
    user.roles.some((role) => {
      const roleName =
        typeof role === "string"
          ? role
          : role?.name ?? role?.roleName;

      return (
        typeof roleName === "string" &&
        roleName.trim().toLowerCase() === "admin"
      );
    });

  /* ================= LOADING ================= */

  // IMPORTANT: All hooks above are unconditional.
  // Do not add hooks below this loading condition.

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 dark:bg-black">
        <ActivityIndicator size="large" color="#6366f1" />

        <Text className="mt-3 text-gray-500 dark:text-gray-400">
          Loading dashboard...
        </Text>
      </View>
    );
  }

  /* ================= MAIN UI ================= */

  return (
    <AppLayout>
      <View className="flex-1 bg-white dark:bg-black">
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: 16,
            paddingBottom: 30 + insets.bottom,
            width: "100%",
            maxWidth: 900,
            alignSelf: "center",
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#6366f1"
            />
          }
        >
          {/* HEADER */}

          <View className="mb-5 flex-row flex-wrap items-end justify-between">
            <View className="mb-2 min-w-[200px] flex-1 pr-2">
              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                {getGreeting()},
              </Text>

              <Text className="text-xl font-bold text-gray-900 dark:text-white">
                {user?.name || "User"}
              </Text>

              <Text className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Here's an overview of your LIVETAG system
              </Text>
            </View>

            {isAdmin && (
              <View className="mb-2 flex-row items-center gap-2">
                <TouchableOpacity
                  onPress={() => navigation.navigate("CreateUser")}
                  activeOpacity={0.7}
                  className="rounded-lg border border-blue-500 px-3 py-2"
                >
                  <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                    Add User
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => navigation.navigate("UserManagement")}
                  activeOpacity={0.7}
                  className="rounded-lg border border-blue-500 px-3 py-2"
                >
                  <Text className="text-sm font-semibold text-blue-600 dark:text-blue-400">
                    Users
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* STATISTICS */}

          <View style={{ flexDirection: "row", flexWrap: "wrap", margin: -6 }}>
            <StatCard
              title="Total Devices"
              value={totalDevices}
              icon={Monitor}
              columns={statColumns}
            />

            <StatCard
              title="Online Devices"
              value={onlineDevices.length}
              icon={Wifi}
              columns={statColumns}
            />

            <StatCard
              title="Offline Devices"
              value={offlineDevices.length}
              icon={WifiOff}
              columns={statColumns}
            />

            <StatCard
              title="System Status"
              value="Active"
              icon={Activity}
              columns={statColumns}
            />
          </View>

          {/* DEVICE STATUS */}

          <View className="mt-4 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-[#1a1a1a]">
            <SectionHeader
              title="Device Status"
              onPress={goToGroups}
            />

            {devices.length === 0 ? (
              <View className="items-center py-6">
                <Monitor size={38} color="#9ca3af" />

                <Text className="mt-3 text-center text-sm text-gray-500 dark:text-gray-400">
                  No devices registered yet
                </Text>

                <TouchableOpacity
                  onPress={goToGroups}
                  className="mt-3"
                >
                  <Text className="text-sm text-blue-600 dark:text-blue-400">
                    Add your first device
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                {/* ONLINE DEVICES */}

                {onlineDevices.length > 0 && (
                  <View className="mb-3">
                    <Text className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      Online
                    </Text>

                    {onlineDevices.map((device) => (
                      <DeviceItem
                        key={device.id}
                        device={device}
                        online={true}
                        onPress={goToFrames}
                      />
                    ))}
                  </View>
                )}

                {/* OFFLINE DEVICES */}

                {offlineDevices.length > 0 && (
                  <View>
                    <Text className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                      Offline
                    </Text>

                    {offlineDevices.slice(0, 5).map((device) => (
                      <DeviceItem
                        key={device.id}
                        device={device}
                        online={false}
                        onPress={goToFrames}
                      />
                    ))}

                    {offlineDevices.length > 5 && (
                      <TouchableOpacity
                        onPress={goToGroups}
                        className="py-3"
                      >
                        <Text className="text-center text-sm text-blue-600 dark:text-blue-400">
                          +{offlineDevices.length - 5} more devices
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </>
            )}
          </View>

          {/* SYSTEM INFORMATION */}

          <View className="mt-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#1a1a1a]">
            <View className="mb-4 flex-row items-center">
              <Server size={19} color="#9ca3af" />

              <Text className="ml-3 text-base font-semibold text-gray-900 dark:text-white">
                System Information
              </Text>
            </View>

            <View className="mb-4">
              <Text className="text-sm text-gray-500 dark:text-gray-400">
                Host URL
              </Text>

              <Text
                className="mt-1 text-sm text-gray-900 dark:text-white"
                selectable
              >
                {api.defaults.baseURL || "Not configured"}
              </Text>
            </View>

            <View className="flex-row">
              <View className="flex-1">
                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Total Devices
                </Text>

                <Text className="mt-1 text-lg font-semibold text-gray-900 dark:text-white">
                  {totalDevices}
                </Text>
              </View>

              <View className="flex-1">
                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Online
                </Text>

                <Text className="mt-1 text-lg font-semibold text-green-600 dark:text-green-500">
                  {onlineDevices.length}
                </Text>
              </View>

              <View className="flex-1">
                <Text className="text-sm text-gray-500 dark:text-gray-400">
                  Offline
                </Text>

                <Text className="mt-1 text-lg font-semibold text-gray-500 dark:text-gray-400">
                  {offlineDevices.length}
                </Text>
              </View>
            </View>
          </View>

          {/* MY APPS */}

          <View className="mb-4 mt-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-[#1a1a1a]">
            <SectionHeader
              title="My Apps"
              onPress={() => navigation.navigate("Apps")}
            />

            {pluginsLoading ? (
              <ActivityIndicator color="#6366f1" />
            ) : plugins.length === 0 ? (
              <Text className="py-3 text-sm text-gray-500 dark:text-gray-400">
                No apps installed.
              </Text>
            ) : (
              plugins.map((plugin) => (
                <TouchableOpacity
                  key={plugin.pluginId}
                  onPress={() =>
                    navigation.navigate("PreviewPage", {
                      pluginId: plugin.pluginId,
                      pluginName: plugin.pluginName,
                    })
                  }
                  activeOpacity={0.8}
                  className="mb-2 flex-row items-center justify-between rounded-lg bg-gray-100 p-3 dark:bg-[#252525]"
                >
                  <View className="mr-3 min-w-0 flex-1">
                    <Text
                      className="text-sm font-medium text-gray-900 dark:text-white"
                      numberOfLines={1}
                    >
                      {plugin.pluginName}
                    </Text>
                  </View>

                  <Text
                    className={`text-xs ${
                      plugin.pluginIsEnabled
                        ? "text-green-600 dark:text-green-400"
                        : "text-gray-500 dark:text-gray-400"
                    }`}
                  >
                    {plugin.pluginIsEnabled ? "Enabled" : "Disabled"}
                  </Text>

                  <ChevronRight
                    size={17}
                    color="#9ca3af"
                    style={{ marginLeft: 8 }}
                  />
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </AppLayout>
  );
}
