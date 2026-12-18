import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Linking } from "react-native";
import Text from "../components/AppText";
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  Send,
  Monitor,
  Puzzle,
  ListMusic,
  Settings,
  Shield,
} from "lucide-react-native";
import Layout from "./Layout";

const faqs = [
  {
    category: "Getting Started",
    question: "What is Livetag?",
    answer:
      "Livetag is a digital signage platform that allows you to manage and display content on connected display devices. You can create custom plugins, organize content into playlists, and control what appears on your screens remotely.",
  },
  {
    category: "Getting Started",
    question: "How do I add my first device?",
    answer:
      "Go to the Devices page and click 'Add Device'. Enter the 6-digit code shown on your display device. Once connected, you can start adding content to your device's playlist.",
  },
  {
    category: "Getting Started",
    question: "What are Apps/Plugins?",
    answer:
      "Apps (or Plugins) are customizable content templates that display information on your devices. You can create your own using HTML and Liquid templating, or use existing ones from the community.",
  },
  {
    category: "Devices",
    question: "Why is my device showing as offline?",
    answer:
      "A device shows as offline when it hasn't communicated with our servers recently. Check your device's internet connection, power supply, and ensure the Livetag software is running. The device will automatically reconnect when the connection is restored.",
  },
  {
    category: "Devices",
    question: "How do I rename a device?",
    answer:
      "Click on the device card to open its playlist, then click the settings icon. From there, you can edit the device name and other settings.",
  },
  {
    category: "Playlists",
    question: "How do playlists work?",
    answer:
      "Each device has a playlist that determines what content is displayed. You can add multiple apps to a playlist, set their duration, priority, and schedule when they should appear.",
  },
  {
    category: "Playlists",
    question: "Can I schedule content to appear at specific times?",
    answer:
      "Yes! When adding an app to a playlist, you can set start and end times. The content will only display during those hours.",
  },
  {
    category: "Apps",
    question: "How do I create a custom app?",
    answer:
      "Go to the Developer section and click 'New Plugin'. You'll have access to a visual editor where you can write HTML with Liquid templating, configure data fields, and preview your creation in real-time.",
  },
  {
    category: "Apps",
    question: "What is Liquid templating?",
    answer:
      "Liquid is a templating language that lets you insert dynamic data into your apps. For example, you can display weather data, time, or custom variables using {{ variable_name }} syntax.",
  },
  {
    category: "Account",
    question: "How do I change my password?",
    answer:
      "Go to Account settings, scroll to the Security section, and click 'Change Password'. You'll need to enter your current password and then your new password twice to confirm.",
  },
  {
    category: "Account",
    question: "Can I switch between light and dark themes?",
    answer:
      "Yes! You can toggle between light and dark themes from the sidebar (click the theme switcher) or from Account settings under the Preferences section.",
  },
];

const categories = [
  { name: "all", icon: HelpCircle },
  { name: "Getting Started", icon: HelpCircle },
  { name: "Devices", icon: Monitor },
  { name: "Playlists", icon: ListMusic },
  { name: "Apps", icon: Puzzle },
  { name: "Account", icon: Settings },
];

export default function HelpScreen() {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [category, setCategory] = useState("all");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const filtered =
    category === "all"
      ? faqs
      : faqs.filter((f) => f.category === category);

 const handleSubmit = () => {
  // Check required fields
  if (
    !form.name.trim() ||
    !form.email.trim() ||
    !form.message.trim()
  ) {
    Alert.alert("Error", "Please fill all required fields.");
    return;
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (!emailRegex.test(form.email.trim())) {
    Alert.alert(
      "Invalid Email",
      "Please enter a valid email address."
    );
    return;
  }

  setLoading(true);

  setTimeout(() => {
    setLoading(false);
    setSubmitted(true);

    Alert.alert("Success", "Message sent!");
  }, 1500);
};

  const resetForm = () => {
    setForm({ name: "", email: "", subject: "", message: "" });
    setSubmitted(false);
  };
const openEmail = async () => {
  const email = "support@livetag.in";

  try {
    const url = `mailto:${email}?subject=${encodeURIComponent(
      "Livetag Support"
    )}`;

    await Linking.openURL(url);
  } catch (error) {
    console.error("Email opening error:", error);

    Alert.alert(
      "Unable to open email",
      "Please install or configure Gmail or another email application."
    );
  }
};

  return (
  <Layout>
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <ScrollView
        className="flex-1 bg-white dark:bg-[#1a1a1a]"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 40,
          flexGrow: 1,
        }}
      >
        {/* HEADER */}
        <View className="flex-row items-center gap-3 mt-6 mb-5">
          <View className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl items-center justify-center">
            <HelpCircle size={22} color="#3b82f6" />
          </View>

          <View>
            <Text className="text-xl font-bold text-gray-900 dark:text-white">
              Help Center
            </Text>

            <Text className="text-gray-500 text-sm">
              Find answers or contact us
            </Text>
          </View>
        </View>

        {/* FAQ */}
        <View className="bg-white dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-xl p-4">

          {/* CATEGORY */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View className="flex-row gap-2 mb-4">
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.name}
                  onPress={() => setCategory(c.name)}
                  className={`px-3 py-1.5 rounded-full flex-row items-center gap-1 ${
                    category === c.name
                      ? "bg-blue-100 dark:bg-blue-900/40"
                      : "bg-gray-200 dark:bg-gray-800"
                  }`}
                >
                  <c.icon size={14} color="#3b82f6" />

                  <Text className="text-gray-800 dark:text-gray-200">
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          {/* FAQ LIST */}
          {filtered.map((faq, index) => (
            <View
              key={`${faq.category}-${faq.question}`}
              className="border border-gray-300 dark:border-gray-700 rounded-lg mb-2"
            >
              <TouchableOpacity
                onPress={() =>
                  setExpanded(expanded === index ? null : index)
                }
                className="flex-row items-center justify-between p-3"
                activeOpacity={0.7}
              >
                <Text className="flex-1 text-gray-800 dark:text-gray-100">
                  {faq.question}
                </Text>

                {expanded === index ? (
                  <ChevronUp size={20} color="#9CA3AF" />
                ) : (
                  <ChevronDown size={20} color="#9CA3AF" />
                )}
              </TouchableOpacity>

              {expanded === index && (
                <View className="px-3 pb-3">
                  <Text className="text-gray-800 dark:text-gray-100 text-sm leading-6">
                    {faq.answer}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* CONTACT FORM */}
        <View className="bg-white dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-xl p-4 mt-4">

          {submitted ? (
            <View className="items-center py-6">
              <CheckCircle size={40} color="green" />

              <Text className="mt-3 text-gray-900 dark:text-white font-semibold">
                Message Sent!
              </Text>

              <TouchableOpacity
                onPress={resetForm}
                className="mt-4 bg-gray-300 dark:bg-gray-700 px-4 py-2 rounded-lg"
              >
                <Text className="text-gray-900 dark:text-white">
                  Send Again
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* NAME */}
              <TextInput
                placeholder="Name *"
                placeholderTextColor="#9CA3AF"
                value={form.name}
                returnKeyType="next"
                onChangeText={(t) =>
                  setForm((prev) => ({ ...prev, name: t }))
                }
                className="border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1a1a1a] text-black dark:text-white p-3 rounded-lg mb-3"
              />

              {/* EMAIL */}
              <TextInput
                placeholder="Email *"
                placeholderTextColor="#9CA3AF"
                value={form.email}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                onChangeText={(t) =>
                  setForm((prev) => ({ ...prev, email: t }))
                }
                className="border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1a1a1a] text-black dark:text-white p-3 rounded-lg mb-3"
              />

              {/* SUBJECT */}
              <TextInput
                placeholder="Subject"
                placeholderTextColor="#9CA3AF"
                value={form.subject}
                returnKeyType="next"
                onChangeText={(t) =>
                  setForm((prev) => ({ ...prev, subject: t }))
                }
                className="border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1a1a1a] text-black dark:text-white p-3 rounded-lg mb-3"
              />

              {/* MESSAGE */}
              <TextInput
                placeholder="Message *"
                placeholderTextColor="#9CA3AF"
                value={form.message}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                onChangeText={(t) =>
                  setForm((prev) => ({ ...prev, message: t }))
                }
                style={{ minHeight: 110 }}
                className="border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1a1a1a] text-black dark:text-white p-3 rounded-lg mb-3"
              />

              {/* SEND BUTTON */}
              <TouchableOpacity
                onPress={handleSubmit}
                disabled={loading}
                activeOpacity={0.8}
                className={`bg-blue-600 py-3 rounded-lg flex-row justify-center items-center ${
                  loading ? "opacity-60" : ""
                }`}
              >
                <Send color="white" size={16} />

                <Text className="text-white ml-2 font-semibold">
                  {loading ? "Sending..." : "Send Message"}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* URGENT HELP */}
        <View className="bg-white dark:bg-[#1a1a1a] border border-gray-300 dark:border-gray-700 rounded-xl p-4 mt-5 mb-10">

          <View className="flex-row items-center gap-2 mb-2">
            <Shield size={18} color="#3b82f6" />
            <Text className="font-semibold text-black dark:text-white">
              Need urgent help?
            </Text>
          </View>

          <Text className="text-sm text-black dark:text-white mb-2">
            Contact us directly for critical issues:
          </Text>
  <TouchableOpacity
             onPress={openEmail}
             accessibilityRole="link"
             accessibilityLabel="Email support@livetag.in"
             className="self-start py-1"
             activeOpacity={0.7}
           >
             <Text className="text-base text-blue-600 dark:text-blue-400">
              support@livetag.in
             </Text>
           </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </Layout>
);
}