import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.vslvctm.motoq.offline",
  appName: "MotoQ",
  webDir: "out",
  server: {
    androidScheme: "https",
  },
  plugins: {
    SystemBars: {
      insetsHandling: "css",
      style: "LIGHT",
    },
    StatusBar: {
      overlaysWebView: false,
      style: "LIGHT",
      backgroundColor: "#FFFFFF",
    },
    LocalNotifications: {
      smallIcon: "ic_stat_motoq",
      iconColor: "#0B2F1B",
      sound: "beep.wav",
    },
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: "#FDFDFD",
      showSpinner: false,
      androidScaleType: "CENTER_CROP",
    },
  },
};

export default config;
