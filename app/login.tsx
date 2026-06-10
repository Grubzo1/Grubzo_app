import { AlertModal } from "@/components/alert-modal";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useAuth, UserType } from "@/contexts/auth-context";
import { useThemeColor } from "@/hooks/use-theme-color";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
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

const USER_TYPES: { labelKey: string; value: UserType }[] = [
  { labelKey: "login.staff", value: "STAFF" },
  { labelKey: "login.hotelAdmin", value: "HOTEL_ADMIN" },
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

  const { t } = useTranslation();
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
        t("login.invalidNumber"),
        t("login.invalidNumberMsg"),
      );
      return;
    }

    setIsLoading(true);
    const success = await login(mobile, userType);

    setIsLoading(false);
    if (success) {
      setOtpSent(true);
      startCooldown();
      showAlert("success", t("login.otpSent"), t("login.otpSentMsg", { mobile }));
    } else {
      showAlert("error", t("login.error"), t("login.otpFailedMsg"));
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      showAlert("error", t("login.invalidOtp"), t("login.invalidOtpMsg"));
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
        t("login.invalidOtp"),
        t("login.otpIncorrectMsg"),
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
              {t("login.title")}
            </ThemedText>
            <ThemedText style={styles.subtitle}>
              {t("login.subtitle")}
            </ThemedText>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>{t("login.role")}</ThemedText>
              <TouchableOpacity
                style={[styles.dropdown, { borderColor }]}
                onPress={() => setDropdownOpen(!dropdownOpen)}
                activeOpacity={0.7}
              >
                <ThemedText style={styles.dropdownText}>
                  {t(USER_TYPES.find((t2) => t2.value === userType)?.labelKey || "login.staff")}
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
                        {t(type.labelKey)}
                      </ThemedText>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.label}>{t("login.mobileNumber")}</ThemedText>
              <View style={[styles.inputWrapper, { borderColor }]}>
                <ThemedText style={styles.countryCode}>+91</ThemedText>
                <TextInput
                  style={[styles.input, { color: textColor }]}
                  placeholder={t("login.enterMobile")}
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
                <ThemedText style={styles.label}>{t("login.enterOtp")}</ThemedText>
                <View style={[styles.inputWrapper, { borderColor }]}>
                  <TextInput
                    style={[styles.input, { color: textColor }]}
                    placeholder={t("login.enterOtpPlaceholder")}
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
                  {isLoading ? t("login.sending") : t("login.sendOtp")}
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
                  {isLoading ? t("login.verifying") : t("login.verifyLogin")}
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
                    ? `${t("login.resendOtp")} ${Math.floor(cooldown / 60)}:${(cooldown % 60).toString().padStart(2, "0")}`
                    : t("login.resendOtp")}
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
