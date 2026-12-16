
import React, { useState, useEffect } from "react";

import {
  View,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  ToastAndroid,
  Alert,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Eye, EyeOff, ArrowLeft } from "lucide-react-native";
import { Formik } from "formik";
import * as Yup from "yup";

import { RootStackParamList } from "../../App";
import Text from "../components/AppText";
import AppButton from "../components/AppButton";
import api from "../lib/api";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "ResetPassword"
>;

type ResetPasswordResponse = {
  success?: boolean;
  message?: string;
};

type ResetFormValues = {
  password: string;
  confirmPassword: string;
};

// ------------------------------------------
// VALIDATION
// ------------------------------------------

const ResetSchema = Yup.object().shape({
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .matches(/[a-z]/, "Must contain a lowercase letter")
    .matches(/[A-Z]/, "Must contain an uppercase letter")
    .matches(
      /[!@#$%^&*(),.?":{}|<>]/,
      "Must contain a special character"
    )
    .required("Password is required"),

  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords must match")
    .required("Confirm password is required"),
});

// ------------------------------------------
// SCREEN
// ------------------------------------------

const ResetPasswordScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const token = route.params?.token;

  // ------------------------------------------
  // KEYBOARD LISTENERS
  // ------------------------------------------

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios"
        ? "keyboardWillShow"
        : "keyboardDidShow";

    const hideEvent =
      Platform.OS === "ios"
        ? "keyboardWillHide"
        : "keyboardDidHide";

    const showSubscription = Keyboard.addListener(
      showEvent,
      () => setKeyboardVisible(true)
    );

    const hideSubscription = Keyboard.addListener(
      hideEvent,
      () => setKeyboardVisible(false)
    );

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  // ------------------------------------------
  // SHOW MESSAGE
  // ------------------------------------------

  const showMessage = (message: string) => {
    if (Platform.OS === "android") {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert("", message);
    }
  };

  // ------------------------------------------
  // RESET PASSWORD API
  // ------------------------------------------

  const handleResetPassword = async (
    values: ResetFormValues
  ) => {
    if (loading) return;

    if (!token?.trim()) {
      showMessage("Invalid or expired password reset link.");
      return;
    }

    Keyboard.dismiss();
    setLoading(true);

    try {
      const response = await api.post<ResetPasswordResponse>(
        "/auth/reset-password",
        {
          token,
          newPassword: values.password,
        }
      );

      showMessage(
        response.data?.message ||
        "Password reset successfully"
      );

      navigation.navigate("Login");

    } catch (err: any) {
      console.log(
        "RESET PASSWORD ERROR:",
        err?.response?.data || err
      );

      if (!err?.response) {
        showMessage("Server unreachable");
        return;
      }

      const backendMessage =
        err?.response?.data?.message ||
        "Unable to reset password. Please try again.";

      showMessage(backendMessage);

    } finally {
      setLoading(false);
    }
  };

  // ------------------------------------------
  // INVALID TOKEN
  // ------------------------------------------

  if (!token?.trim()) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-gray-100 px-6 dark:bg-black">

        <View className="w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#1a1a1a]">

          <Text className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
            Invalid Reset Link
          </Text>

          <Text className="mb-6 text-sm text-gray-500 dark:text-gray-400">
            This password reset link is missing its token or has expired.
            Please request a new link.
          </Text>

          <AppButton
            title="Forgot Password"
            onPress={() => navigation.navigate("ForgotPassword")}
            variant="primary"
          />

          <View className="mt-3">
            <AppButton
              title="Back to Login"
              onPress={() => navigation.navigate("Login")}
              variant="outline"
            />
          </View>

        </View>
      </SafeAreaView>
    );
  }

  // ------------------------------------------
  // UI
  // ------------------------------------------

  return (
    <SafeAreaView className="flex-1 bg-gray-100 dark:bg-black">

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: keyboardVisible ? "flex-start" : "center",
            paddingHorizontal: 16,
            paddingTop: keyboardVisible ? 12 : 24,
            paddingBottom: 32,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={
            Platform.OS === "ios" ? "interactive" : "on-drag"
          }
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled
        >

          <View className="w-full items-center">

            <View className="relative w-full max-w-md rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#1a1a1a]">

              {/* BACK TO LOGIN */}

              <Pressable
                onPress={() => navigation.navigate("Login")}
                disabled={loading}
                className="mb-5 flex-row items-center self-start"
              >
                <ArrowLeft size={18} color="#3B82F6" />

                <Text className="ml-2 text-sm font-medium text-blue-500">
                  Back to Login
                </Text>
              </Pressable>

              {/* HEADER */}

              <View className="mb-6 flex-row items-center gap-2">

                <View className="h-6 w-5 items-center justify-center border border-blue-300 bg-gray-100 dark:bg-black">
                  <Text className="text-sm font-thin text-gray-800 dark:text-gray-100">
                    #
                  </Text>
                </View>

                <Text className="text-2xl font-semibold text-gray-900 dark:text-white">
                  LIVETAG
                </Text>

              </View>

              {/* TITLE */}

              <View className="absolute right-0 top-0 rounded-b bg-gray-300 px-3 py-1.5 dark:bg-gray-700">
                <Text className="text-sm font-medium text-gray-800 dark:text-white">
                  RESET PASSWORD
                </Text>
              </View>

              <Text className="mb-6 text-sm text-gray-500 dark:text-gray-400">
                Enter your new password and confirm it to reset your account password.
              </Text>

              {/* LOADING OVERLAY */}

              {loading && (
                <View className="absolute inset-0 z-50 items-center justify-center rounded-lg bg-black/60">

                  <ActivityIndicator
                    size="large"
                    color="#ffffff"
                  />

                  <Text className="mt-2 text-white">
                    Resetting password...
                  </Text>

                </View>
              )}

              {/* FORM */}

              <Formik<ResetFormValues>
                initialValues={{
                  password: "",
                  confirmPassword: "",
                }}
                validationSchema={ResetSchema}
                onSubmit={handleResetPassword}
              >

                {({
                  handleChange,
                  handleBlur,
                  handleSubmit,
                  values,
                  errors,
                  touched,
                }) => (

                  <View className="gap-4">

                    {/* NEW PASSWORD */}

                    <View>

                      <Text className="mb-1 text-sm font-medium text-gray-600 dark:text-gray-300">
                        New Password
                      </Text>

                      <View className="relative">

                        <TextInput
                          placeholder="Enter your password"
                          placeholderTextColor="#9CA3AF"
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoComplete="new-password"
                          textContentType="newPassword"
                          value={values.password}
                          onChangeText={handleChange("password")}
                          onBlur={handleBlur("password")}
                          editable={!loading}
                          returnKeyType="next"
                          className="rounded-md border border-gray-300 bg-gray-100 px-3 py-2.5 pr-12 text-black dark:border-gray-700 dark:bg-[#252525] dark:text-white"
                        />

                        <Pressable
                          onPress={() =>
                            setShowPassword(previous => !previous)
                          }
                          disabled={loading}
                          className="absolute right-3 top-2.5"
                          hitSlop={8}
                        >
                          {showPassword ? (
                            <EyeOff size={18} color="#9CA3AF" />
                          ) : (
                            <Eye size={18} color="#9CA3AF" />
                          )}
                        </Pressable>

                      </View>

                      {errors.password && touched.password && (
                        <Text className="ml-1 mt-1 text-sm text-red-500">
                          {errors.password}
                        </Text>
                      )}

                    </View>

                    {/* CONFIRM PASSWORD */}

                    <View>

                      <Text className="mb-1 text-sm font-medium text-gray-600 dark:text-gray-300">
                        Confirm Password
                      </Text>

                      <View className="relative">

                        <TextInput
                          placeholder="Confirm password"
                          placeholderTextColor="#9CA3AF"
                          secureTextEntry={!showConfirmPassword}
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoComplete="new-password"
                          textContentType="newPassword"
                          value={values.confirmPassword}
                          onChangeText={handleChange("confirmPassword")}
                          onBlur={handleBlur("confirmPassword")}
                          editable={!loading}
                          returnKeyType="done"
                          onSubmitEditing={() => handleSubmit()}
                          className="rounded-md border border-gray-300 bg-gray-100 px-3 py-2.5 pr-12 text-black dark:border-gray-700 dark:bg-[#252525] dark:text-white"
                        />

                        <Pressable
                          onPress={() =>
                            setShowConfirmPassword(previous => !previous)
                          }
                          disabled={loading}
                          className="absolute right-3 top-2.5"
                          hitSlop={8}
                        >
                          {showConfirmPassword ? (
                            <EyeOff size={18} color="#9CA3AF" />
                          ) : (
                            <Eye size={18} color="#9CA3AF" />
                          )}
                        </Pressable>

                      </View>

                      {errors.confirmPassword && touched.confirmPassword && (
                        <Text className="ml-1 mt-1 text-sm text-red-500">
                          {errors.confirmPassword}
                        </Text>
                      )}

                    </View>

                    {/* BUTTONS */}

                    <View className="flex-col gap-3 pt-2">

                      <AppButton
                        title={
                          loading
                            ? "Resetting..."
                            : "Reset Password"
                        }
                        onPress={() => handleSubmit()}
                        variant="outline"
                        loading={loading}
                        disabled={loading}
                      />

                      <AppButton
                        title="Back to Login"
                        onPress={() => navigation.navigate("Login")}
                        variant="secondary"
                        disabled={loading}
                      />

                    </View>

                  </View>

                )}

              </Formik>

            </View>

          </View>

        </ScrollView>

      </KeyboardAvoidingView>

    </SafeAreaView>
  );
};

export default ResetPasswordScreen;
