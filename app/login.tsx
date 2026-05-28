import { AlertModal } from "@/components/alert-modal";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuth, UserType } from "@/contexts/auth-context";
import { useThemeColor } from "@/hooks/use-theme-color";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const USER_TYPES: { label: string; value: UserType }[] = [
  { label: "Staff", value: "STAFF" },
];

const COOLDOWN_SECONDS = 90;

export default function LoginScreen() {
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [userType, setUserType] = useState<UserType>("STAFF");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [alert, setAlert] = useState({
    visible: false,
    type: "error" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  const primaryColor = useThemeColor({}, "primary");
  const placeholderColor = useThemeColor({}, "placeholder");
  const borderColor = useThemeColor({}, "border");
  const textColor = useThemeColor({}, "text");

  const { login, verifyOTP } = useAuth();

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlert({ visible: true, type, title, message });
  };

  const startCooldown = useCallback(() => {
    setCooldown(COOLDOWN_SECONDS);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleSendOTP = async () => {
    if (!mobile || mobile.length < 10) {
      showAlert(
        "error",
        "Invalid Number",
        "Please enter a valid 10-digit mobile number",
      );
      return;
    }

    setIsLoading(true);
    const success = await login(mobile, userType);

    setIsLoading(false);
    if (success) {
      setOtpSent(true);
      startCooldown();
      showAlert("success", "OTP Sent", `OTP has been sent to +91${mobile}`);
    } else {
      showAlert("error", "Error", "Failed to send OTP. Please try again.");
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      showAlert("error", "Invalid OTP", "Please enter a valid 6-digit OTP");
      return;
    }

    setIsLoading(true);
    const success = await verifyOTP(otp);
    setIsLoading(false);
    if (success) {
      router.replace("/(tabs)");
    } else {
      showAlert(
        "error",
        "Invalid OTP",
        "The OTP you entered is incorrect. Please try again.",
      );
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
              tintColor="#FFC915"
            />
            <ThemedText type="title" style={styles.title}>
              Login
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              Sign in to track your earnings
            </ThemedText>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>Role</ThemedText>
              <TouchableOpacity
                style={[styles.dropdown, { borderColor }]}
                onPress={() => setDropdownOpen(!dropdownOpen)}
                activeOpacity={0.7}
              >
                <ThemedText style={styles.dropdownText}>
                  {USER_TYPES.find((t) => t.value === userType)?.label}
                </ThemedText>
                <ThemedText style={styles.dropdownArrow}>
                  {dropdownOpen ? "▲" : "▼"}
                </ThemedText>
              </TouchableOpacity>
              {dropdownOpen && (
                <View style={[styles.dropdownList, { borderColor }]}>
                  {USER_TYPES.map((type) => (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.dropdownItem,
                        userType === type.value && {
                          backgroundColor: primaryColor + "20",
                        },
                      ]}
                      onPress={() => {
                        setUserType(type.value);
                        setDropdownOpen(false);
                      }}
                    >
                      <ThemedText
                        style={[
                          styles.dropdownItemText,
                          userType === type.value && {
                            color: primaryColor,
                            fontWeight: "600",
                          },
                        ]}
                      >
                        {type.label}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>Mobile Number</ThemedText>
              <View style={[styles.inputWrapper, { borderColor }]}>
                <ThemedText style={styles.countryCode}>+91</ThemedText>
                <TextInput
                  style={[styles.input, { color: textColor }]}
                  placeholder="Enter mobile number"
                  placeholderTextColor={placeholderColor}
                  value={mobile}
                  onChangeText={setMobile}
                  keyboardType="number-pad"
                  maxLength={10}
                  editable={!otpSent}
                />
              </View>
            </View>

            {otpSent && (
              <View style={styles.inputContainer}>
                <ThemedText style={styles.label}>Enter OTP</ThemedText>
                <View style={[styles.inputWrapper, { borderColor }]}>
                  <TextInput
                    style={[styles.input, { color: textColor }]}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor={placeholderColor}
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                </View>
              </View>
            )}

            {!otpSent ? (
              <TouchableOpacity
                style={[
                  styles.loginButton,
                  { backgroundColor: primaryColor },
                  (mobile.length < 10 || isLoading) &&
                    styles.loginButtonDisabled,
                ]}
                onPress={handleSendOTP}
                disabled={mobile.length < 10 || isLoading}
              >
                <ThemedText style={styles.loginButtonText}>
                  {isLoading ? "Sending..." : "Send OTP"}
                </ThemedText>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[
                  styles.loginButton,
                  { backgroundColor: primaryColor },
                  (otp.length !== 6 || isLoading) && styles.loginButtonDisabled,
                ]}
                onPress={handleVerifyOTP}
                disabled={otp.length !== 6 || isLoading}
              >
                <ThemedText style={styles.loginButtonText}>
                  {isLoading ? "Verifying..." : "Verify & Login"}
                </ThemedText>
              </TouchableOpacity>
            )}

            {otpSent && (
              <TouchableOpacity
                style={[
                  styles.resendOtp,
                  { borderColor },
                  cooldown > 0 && styles.resendOtpDisabled,
                ]}
                onPress={cooldown === 0 ? handleSendOTP : undefined}
                disabled={cooldown > 0}
              >
                <ThemedText
                  style={[
                    styles.resendOtpText,
                    cooldown > 0 && styles.resendOtpTextDisabled,
                  ]}
                >
                  {cooldown > 0
                    ? `Resend OTP in ${Math.floor(cooldown / 60)}:${(cooldown % 60).toString().padStart(2, "0")}`
                    : "Resend OTP"}
                </ThemedText>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <AlertModal
        visible={alert.visible}
        type={alert.type}
        title={alert.title}
        message={alert.message}
        onClose={() => setAlert((prev) => ({ ...prev, visible: false }))}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: "center",
  },
  form: {
    width: "100%",
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dropdownText: {
    fontSize: 16,
  },
  dropdownArrow: {
    fontSize: 12,
    opacity: 0.6,
  },
  dropdownList: {
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 4,
    overflow: "hidden",
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownItemText: {
    fontSize: 16,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    backgroundColor: "transparent",
  },
  countryCode: {
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: "500",
  },
  input: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
  },
  loginButton: {
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 16,
  },
  loginButtonDisabled: {
    opacity: 0.6,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  resendOtp: {
    paddingVertical: 12,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    marginTop: 8,
  },
  resendOtpDisabled: {
    opacity: 0.5,
  },
  resendOtpText: {
    fontSize: 14,
  },
  resendOtpTextDisabled: {
    opacity: 0.6,
  },
});
