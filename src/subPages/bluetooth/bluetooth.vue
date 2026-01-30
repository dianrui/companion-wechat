<script setup lang="ts">
import { useBleStore } from "@/store/useBleStore";
import { useMessage } from "wot-design-uni";
import { parseLastOnlineAtToMs } from "@/utils";

definePage({
  name: "bluetooth",
  layout: "default",
});
const globalLoading = useGlobalLoading();
const globalToast = useGlobalToast();
const globalMessage = useGlobalMessage();
const router = useRouter();
const rate = ref<number>(1);
const message = useMessage("wd-message-box-slot");
const bleStore = useBleStore();
const userStore = useUserStore();
// 进入页面立即清空上一次扫描结果，避免未扫描完成前展示历史列表
bleStore.clearScanResults();

class FlowCancelled extends Error {
  constructor() {
    super("FLOW_CANCELLED");
    this.name = "FlowCancelled";
  }
}

const busy = ref(false);
const busyDeviceId = ref<string | null>(null);
const busyAction = ref<"wifi" | "bind" | "volume" | "netStatus" | null>(null);
const wifiScanning = ref(false);
const wifiScanError = ref<string | null>(null);
const usingDemoWifiList = ref(false);
const demoWifiList = ref<Array<{ ssid: string }>>([
  { ssid: "DemoWiFi-2.4G" },
  { ssid: "DemoWiFi-5G" },
  { ssid: "家庭路由器" },
]);
const isAuthenticated = computed(() => userStore.isAuthenticated);
const demoDeviceState = reactive({
  volume: 35,
  cloudNetworkConnected: false,
  cloudNetworkSsid: "",
});

// Card action menu ("操作") state.
const showOpsSheet = ref(false);
const opsDeviceId = ref<string | null>(null);
// Guard: disable "操作" immediately after selecting an action, before `busy` flips.
const opsSelecting = ref(false);

// Network status popup state.
const showNetworkStatusPopup = ref(false);
const networkStatusData = ref<Record<string, any> | null>(null);
const networkStatusViewState = ref<{
  resolve: () => void;
  reject: (e: any) => void;
} | null>(null);

// OTA update popup state.
const showOtaPopup = ref(false);
const otaCheckLoading = ref(false);
const otaStarting = ref(false);

function isBusyFor(
  deviceId: string,
  action?: "wifi" | "bind" | "volume" | "netStatus",
) {
  if (!busy.value) return false;
  if (busyDeviceId.value !== deviceId) return false;
  if (!action) return true;
  return busyAction.value === action;
}

/** 绑定设备列表 */
const boundDevices = ref<
  Array<{
    deviceSn: string;
    bluetoothMac?: string;
    cloudNetworkConnected?: boolean;
    cloudNetworkSsid?: string;
    lastOnlineAt?: string | number;
  }>
>([]);

function normalizeMac(mac: string) {
  return mac.toLowerCase().replace(/[:\\-]/g, "");
}

function normalizeDeviceKey(id: string) {
  // WeChat may return MAC with ":" or "-" and with different casing.
  // Normalize so BLE snapshot updates always hit the same cache key.
  return id.toLowerCase().replace(/[:\\-]/g, "");
}

// Cache network status read from the device via BLE (`network.status.get`).
// This is used to refresh the card display without waiting for backend sync.
const bleNetworkSnapshotByDeviceKey = reactive<
  Record<string, { connected: boolean; ssid?: string | null; fetchedAtMs: number }>
>({});

function isOnlineWithinSeconds(
  lastOnlineAt?: string | number | null,
  thresholdSeconds = 120,
) {
  const lastMs = parseLastOnlineAtToMs(lastOnlineAt ?? null);
  if (lastMs == null) return false;
  return Date.now() - lastMs <= thresholdSeconds * 1000;
}

function getRecentBleSnapshot(deviceId: string, ttlMs = 2 * 60 * 1000) {
  const key = normalizeDeviceKey(deviceId);
  const snap = bleNetworkSnapshotByDeviceKey[key];
  if (!snap) return null;
  if (Date.now() - snap.fetchedAtMs > ttlMs) return null;
  return snap;
}

function setBleSnapshot(
  deviceId: string,
  status: { connected: boolean; ssid?: string | null },
) {
  const key = normalizeDeviceKey(deviceId);
  bleNetworkSnapshotByDeviceKey[key] = {
    connected: status.connected === true,
    ssid: typeof status.ssid === "string" ? status.ssid : status.ssid ?? null,
    fetchedAtMs: Date.now(),
  };
}

async function refreshBleSnapshot(deviceId: string) {
  const status = await bleStore.refreshNetworkStatus();
  setBleSnapshot(deviceId, status as any);
  return status as any;
}

/**
 * Device may return SSID as an escaped UTF-8 byte string like "\\xE7\\x9D\\xBF".
 * Decode for UI display only.
 */
function decodeSsidForDisplay(ssid: string | null | undefined) {
  if (!ssid) return "";

  // Fast path: only attempt decode if it looks like it contains "\xNN".
  if (!/\\x[0-9a-fA-F]{2}/.test(ssid)) return ssid;

  // If the string already contains non-ASCII chars, it's likely already decoded.
  for (let i = 0; i < ssid.length; i++) {
    if (ssid.charCodeAt(i) > 0x7f) return ssid;
  }

  const bytes: number[] = [];
  for (let i = 0; i < ssid.length; ) {
    if (ssid[i] === "\\" && ssid[i + 1] === "x" && i + 3 < ssid.length) {
      const hex = ssid.slice(i + 2, i + 4);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        bytes.push(Number.parseInt(hex, 16));
        i += 4;
        continue;
      }
    }

    // Preserve normal ASCII characters as bytes so mixed SSIDs still render correctly.
    bytes.push(ssid.charCodeAt(i) & 0x7f);
    i += 1;
  }

  try {
    // TextDecoder exists in modern runtimes (including recent WeChat base library).
    // Keep a fallback for older environments.
    // @ts-expect-error - TextDecoder may not exist depending on runtime.
    if (typeof TextDecoder !== "undefined") {
      // @ts-expect-error - runtime global.
      return new TextDecoder("utf-8", { fatal: false }).decode(
        new Uint8Array(bytes),
      );
    }
  } catch {}

  try {
    // Percent-decode bytes as UTF-8 without relying on legacy globals like `escape`.
    let pct = "";
    for (const b of bytes) pct += `%${b.toString(16).padStart(2, "0")}`;
    return decodeURIComponent(pct);
  } catch {
    return ssid;
  }
}

/**
 * Mini-program -> Bot Wi-Fi provisioning compatibility:
 *
 * - Bot currently connects via a root shell command like:
 *   `cmd wifi connect-network "$ssid" wpa2 "$password"`
 * - Some Bot builds write that command using a byte-oriented method, which corrupts non-ASCII chars.
 * - Also, Android `cmd wifi connect-network` does NOT interpret "\\xNN" sequences as escapes.
 *
 * Workaround (no Bot upgrade):
 * Send an ASCII-only SSID/password expression that the shell expands to UTF-8 bytes:
 *   $(printf '%b' '\xE7\x9D\xBF...')
 */
function encodeTextUtf8(text: string): Uint8Array {
  // WeChat base library may or may not provide TextEncoder; keep a small polyfill.
  // @ts-expect-error - runtime global.
  if (typeof TextEncoder !== "undefined") {
    // @ts-expect-error - runtime global.
    return new TextEncoder().encode(text);
  }

  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let charCode = text.charCodeAt(i);
    if (charCode < 0x80) {
      bytes.push(charCode);
    } else if (charCode < 0x800) {
      bytes.push(0xc0 | (charCode >> 6));
      bytes.push(0x80 | (charCode & 0x3f));
    } else if (charCode < 0xd800 || charCode >= 0xe000) {
      bytes.push(0xe0 | (charCode >> 12));
      bytes.push(0x80 | ((charCode >> 6) & 0x3f));
      bytes.push(0x80 | (charCode & 0x3f));
    } else {
      // Surrogate pair
      i++;
      const low = text.charCodeAt(i);
      const codePoint =
        0x10000 + (((charCode & 0x3ff) << 10) | (low & 0x3ff));
      bytes.push(0xf0 | (codePoint >> 18));
      bytes.push(0x80 | ((codePoint >> 12) & 0x3f));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function parseIwEscapedSsidToBytes(ssid: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < ssid.length; ) {
    if (ssid[i] === "\\" && ssid[i + 1] === "x" && i + 3 < ssid.length) {
      const hex = ssid.slice(i + 2, i + 4);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        bytes.push(Number.parseInt(hex, 16));
        i += 4;
        continue;
      }
    }
    const code = ssid.charCodeAt(i);
    // For safety: if non-ASCII sneaks in, encode to UTF-8 bytes.
    if (code > 0x7f) {
      const rest = ssid.slice(i);
      bytes.push(...Array.from(encodeTextUtf8(rest)));
      break;
    }
    bytes.push(code & 0xff);
    i += 1;
  }
  return bytes;
}

function toShellPrintfBytesExpr(bytes: number[]) {
  let escaped = "";
  for (const b of bytes) escaped += `\\x${b.toString(16).padStart(2, "0")}`;
  // ASCII-only; expanded by the device shell to UTF-8 bytes.
  return `$(printf '%b' '${escaped}')`;
}

function toBotWifiArg(value: string) {
  // Always use the ASCII-only expansion form to avoid Bot-side encoding corruption and shell expansion issues.
  // If `value` is already in iw-style "\\xNN" form, parse it directly.
  const bytes = /\\x[0-9a-fA-F]{2}/.test(value)
    ? parseIwEscapedSsidToBytes(value)
    : Array.from(encodeTextUtf8(value));
  return toShellPrintfBytesExpr(bytes);
}

async function loadBoundDevices() {
  try {
    const res = await Apis.miniAppDeviceController.getMyDevices({});
    if (!res.devices) {
      boundDevices.value = [];
      return;
    }

    boundDevices.value = res.devices.map((device) => {
      const info: any = (device as any).deviceInfo || {};
      let bluetoothMac: string | undefined;
      if (info?.bluetooth?.mac) bluetoothMac = info.bluetooth.mac as string;

      const link: any = info?.network?.link || null;
      const cloudNetworkConnected = link?.connected === true;
      const cloudNetworkSsid =
        typeof link?.ssid === "string" ? (link.ssid as string) : undefined;
      return {
        deviceSn: device.deviceSn,
        bluetoothMac,
        cloudNetworkConnected,
        cloudNetworkSsid,
        lastOnlineAt: (device as any).lastOnlineAt,
      };
    });
  } catch (error: any) {
    console.error("获取绑定设备失败:", error);
  }
}

/** 合并设备列表和连接状态、绑定状态，未登录时演示卡片置顶 */
const deviceList = computed(() => {
  const merged = bleStore.devices.map((device) => {
    let isBound = false;
    let boundDeviceSn = "";

    const boundDevice = boundDevices.value.find((bd) => {
      if (bd.bluetoothMac) {
        return normalizeMac(bd.bluetoothMac) === normalizeMac(device.deviceId);
      }
      return bd.deviceSn === device.deviceId;
    });

    if (boundDevice) {
      isBound = true;
      boundDeviceSn = boundDevice.deviceSn;
    }

    // Display network status:
    // 1) Prefer the latest status fetched via BLE.
    // 2) Otherwise fallback to backend snapshot, but if device is offline for >2min and has an SSID,
    //    show it as "not connected (last SSID)".
    const bleSnap = getRecentBleSnapshot(device.deviceId);
    const onlineRecently = isOnlineWithinSeconds(boundDevice?.lastOnlineAt, 120);

    const backendSsid = boundDevice?.cloudNetworkSsid;
    const backendConnected = boundDevice?.cloudNetworkConnected === true;

    const cloudNetworkSsid = bleSnap ? (bleSnap.ssid ?? undefined) : backendSsid;
    const cloudNetworkConnected = bleSnap
      ? bleSnap.connected === true
      : onlineRecently
        ? backendConnected
        : false;

    return {
      ...device,
      connected:
        bleStore.connected &&
        bleStore.connectedDevice?.deviceId === device.deviceId,
      bound: isBound,
      deviceSn: boundDeviceSn,
      cloudNetworkConnected,
      cloudNetworkSsid,
      isDemo: false,
    };
  });

  if (!isAuthenticated.value) {
    const demoDevice = {
      deviceId: "demo-device",
      name: "演示设备，仅供体验",
      connected: false,
      bound: true,
      deviceSn: "DEMO-0001",
      cloudNetworkConnected: demoDeviceState.cloudNetworkConnected,
      cloudNetworkSsid: demoDeviceState.cloudNetworkSsid,
      isDemo: true,
    };
    return [demoDevice, ...merged];
  }

  return merged;
});

const opsDevice = computed(() => {
  if (!opsDeviceId.value) return null;
  return deviceList.value.find((d) => d.deviceId === opsDeviceId.value) || null;
});

const opsActions = computed(() => {
  const d = opsDevice.value;
  if (!d) return [];

  const disabledAll = busy.value || opsSelecting.value;
  const actions: Array<any> = [
    { name: "网络状态", disabled: disabledAll, action: "netStatus" },
    { name: "连接网络", disabled: disabledAll, action: "wifi" },
  ];

  if (!d.bound) {
    actions.push({ name: "绑定设备", disabled: disabledAll, action: "bind" });
  }

  actions.push({ name: "调整音量", disabled: disabledAll, action: "volume" });
  actions.push({ name: "检查更新", disabled: disabledAll, action: "ota" });
  actions.push({ name: "修改蓝牙名称", disabled: disabledAll, action: "rename" });
  return actions;
});

function openOps(deviceId: string) {
  if (busy.value || opsSelecting.value) return;
  opsDeviceId.value = deviceId;
  showOpsSheet.value = true;
}

function closeOps() {
  showOpsSheet.value = false;
  opsDeviceId.value = null;
}

async function handleOpsSelect({ item }: { item: any; index: number }) {
  const device = opsDevice.value;
  // Close first (user requested), then perform the action.
  showOpsSheet.value = false;
  opsSelecting.value = true;

  // Give the close animation a moment to finish before starting the next flow.
  await new Promise((resolve) => setTimeout(resolve, 220));

  try {
    if (!device) return;
    if (device.isDemo) {
      if (item?.action === "netStatus") {
        await handleDemoNetworkStatus();
        return;
      }
      if (item?.action === "wifi") {
        await handleDemoConnectNetwork();
        return;
      }
      if (item?.action === "volume") {
        await handleDemoAdjustVolume();
        return;
      }
      return;
    }
    if (item?.action === "netStatus") {
      await handleClickNetworkStatus(device);
      return;
    }
    if (item?.action === "wifi") {
      await handleClickConnectNetwork(device);
      return;
    }
    if (item?.action === "bind") {
      await handleClickBind(device);
      return;
    }
    if (item?.action === "volume") {
      await handleClickAdjustVolume(device);
    }
    if (item?.action === "ota") {
      await handleClickCheckOta(device);
    }
    if (item?.action === "rename") {
      await handleClickRenameBluetooth(device);
    }
  } finally {
    opsSelecting.value = false;
    opsDeviceId.value = null;
  }
}

function toKvRows(data: Record<string, any> | null) {
  if (!data) return [];
  const keyLabels: Record<string, string> = {
    connected: "连接状态",
    ip: "网络地址",
    rssi: "信号强度",
    ssid: "WiFi名称",
  };

  const preferredOrder = ["connected", "ssid", "ip", "rssi"];
  const keys = Object.keys(data);
  keys.sort((a, b) => {
    const ai = preferredOrder.indexOf(a);
    const bi = preferredOrder.indexOf(b);
    if (ai !== -1 || bi !== -1) {
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    }
    return a.localeCompare(b);
  });

  return keys.map((key) => {
    const v = (data as any)[key];

    // Key-specific formatting for better UX.
    if (key === "connected") {
      return {
        id: key,
        label: keyLabels[key] || key,
        value: v === true ? "已连接" : v === false ? "未连接" : "-",
      };
    }

    if (key === "ssid") {
      const ssid = typeof v === "string" ? v : v == null ? "" : String(v);
      return {
        id: key,
        label: keyLabels[key] || key,
        value: decodeSsidForDisplay(ssid) || "-",
      };
    }

    if (key === "rssi") {
      const n = typeof v === "number" ? v : Number(v);
      // Typical RSSI is negative dBm; map to Low/Medium/High.
      let level = "-";
      if (Number.isFinite(n)) {
        level = n >= -60 ? "高" : n >= -75 ? "中" : "低";
      }
      return { id: key, label: keyLabels[key] || key, value: level };
    }

    let value = "-";
    if (v === null || typeof v === "undefined") {
      value = "-";
    } else if (typeof v === "string") {
      value = v || "-";
    } else if (typeof v === "number" || typeof v === "boolean") {
      value = String(v);
    } else {
      try {
        value = JSON.stringify(v);
      } catch {
        value = String(v);
      }
    }

    return { id: key, label: keyLabels[key] || key, value };
  });
}

const networkStatusRows = computed(() => toKvRows(networkStatusData.value));

function closeNetworkStatusPopup() {
  if (networkStatusViewState.value) {
    networkStatusViewState.value.resolve();
    networkStatusViewState.value = null;
  }
  showNetworkStatusPopup.value = false;
}

function viewNetworkStatus(data: Record<string, any>) {
  networkStatusData.value = data;
  showNetworkStatusPopup.value = true;
  return new Promise<void>((resolve, reject) => {
    networkStatusViewState.value = { resolve, reject };
  });
}

/** 检查是否允许返回 */
/** 返回按钮 */
function handleClickLeft() {
  uni.navigateBack();
}

onMounted(async () => {
  // 先获取绑定设备列表
  if (isAuthenticated.value) {
    await loadBoundDevices();
  }

  // 然后扫描蓝牙设备
  globalLoading.loading("蓝牙搜索中...");
  try {
    await bleStore.scan();
    globalLoading.close();

    console.log("扫描到的蓝牙设备:", bleStore.devices);

    if (bleStore.devices.length === 0) {
      globalToast.error("未搜索到蓝牙设备，请确保设备已开启蓝牙并靠近手机");
    } else {
      globalToast.success(`搜索到 ${bleStore.devices.length} 个设备`);
    }
  } catch (error: any) {
    globalLoading.close();
    console.error(error);
    globalToast.error(error?.errMsg || "蓝牙搜索失败，请重试");
  }
});
// watch(
//   () => bleStore.connected,
//   (val) => {
//     if (val) {
//       bleStore.scanWifi()
//     }
//   },
// )
/** 跳转搜索页面 */
function toSearch() {
  router.push({ name: "zy-Bluetooth" });
}

const showWifiPopup = ref(false);
const wifiPickState = ref<{
  resolve: (ssid: string) => void;
  reject: (e: any) => void;
} | null>(null);
const wifiListUi = computed(() =>
  usingDemoWifiList.value ? demoWifiList.value : bleStore.wifiList,
);

const showVolumePopup = ref(false);
const volumeValue = ref(0);
const volumePickState = ref<{
  resolve: (volume: number) => void;
  reject: (e: any) => void;
} | null>(null);

function clampVolume(volume: number) {
  if (!Number.isFinite(volume)) return 0;
  return Math.min(100, Math.max(0, Math.round(volume)));
}

function handleVolumeCancel() {
  if (volumePickState.value) {
    volumePickState.value.reject(new FlowCancelled());
    volumePickState.value = null;
  }
  showVolumePopup.value = false;
}

function handleVolumeConfirm() {
  if (volumePickState.value) {
    volumePickState.value.resolve(clampVolume(volumeValue.value));
    volumePickState.value = null;
  }
  showVolumePopup.value = false;
}

function pickVolume(initialVolume: number): Promise<number> {
  volumeValue.value = clampVolume(initialVolume);
  showVolumePopup.value = true;
  return new Promise<number>((resolve, reject) => {
    volumePickState.value = { resolve, reject };
  });
}
watch(showVolumePopup, (newVal, oldVal) => {
  console.log(`Count changed from ${oldVal} to ${newVal}`);
  if (newVal) {
    message
      .confirm({
        title: "音量调节",
      })
      .then(() => {
        handleVolumeConfirm();
      })
      .catch((error) => {
        console.log(error);
        handleVolumeCancel();
      });
  }
});

function handleVolumeSliderChanging(e: any) {
  volumeValue.value = clampVolume(e?.detail?.value ?? 0);
}

function handleWifiCancel() {
  if (wifiPickState.value) {
    wifiPickState.value.reject(new FlowCancelled());
    wifiPickState.value = null;
  }
  showWifiPopup.value = false;
}

function handleWifiSelectSsid(ssid: string) {
  if (wifiPickState.value) {
    wifiPickState.value.resolve(ssid);
    wifiPickState.value = null;
  }
  showWifiPopup.value = false;
}

function pickWifiSsid(): Promise<string> {
  showWifiPopup.value = true;
  return new Promise<string>((resolve, reject) => {
    wifiPickState.value = { resolve, reject };
  });
}

async function promptWifiPassword(ssid: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    globalMessage.prompt({
      title: "输入WiFi密码",
      msg: decodeSsidForDisplay(ssid),
      inputValue: "",
      inputPlaceholder: "请输入密码",
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      success: (res) => {
        if (res.action === "confirm") {
          resolve(res.value || "");
        } else {
          reject(new FlowCancelled());
        }
      },
      fail: () => reject(new FlowCancelled()),
    });
  });
}

async function ensureBleConnected(device: { deviceId: string; name?: string }) {
  if (
    bleStore.connected &&
    bleStore.connectedDevice?.deviceId !== device.deviceId
  ) {
    try {
      await bleStore.disconnect();
    } catch {}
  }

  globalLoading.loading("连接中...");
  await bleStore.connect(device);
  globalLoading.close();
}

type ToastType = "success" | "error" | "info" | "warning";
type ToastItem = {
  type: ToastType;
  msg: string;
  durationMs?: number;
};

function getToastDurationMs(item: ToastItem) {
  if (typeof item.durationMs === "number") return item.durationMs;
  return item.type === "success" ? 1500 : 2000;
}

async function showToastsSequentially(items: ToastItem[]) {
  for (const item of items) {
    const duration = getToastDurationMs(item);
    globalToast[item.type]({ msg: item.msg, duration });
    await new Promise((resolve) => setTimeout(resolve, duration + 150));
  }
}

async function runWithBleSession(
  device: { deviceId: string; name?: string },
  action: "wifi" | "bind" | "volume" | "netStatus",
  task: (pushToast: (item: ToastItem) => void) => Promise<void>,
) {
  if (busy.value) {
    return;
  }

  const toastItems: ToastItem[] = [];
  const pushToast = (item: ToastItem) => toastItems.push(item);

  busy.value = true;
  busyDeviceId.value = device.deviceId;
  busyAction.value = action;

  try {
    await ensureBleConnected(device);
    await task(pushToast);
  } catch (e: any) {
    if (e instanceof FlowCancelled) {
      return;
    }
    pushToast({ type: "error", msg: e?.message || "操作失败，请重试" });
  } finally {
    showWifiPopup.value = false;
    wifiPickState.value = null;
    wifiScanning.value = false;
    wifiScanError.value = null;
    showVolumePopup.value = false;
    volumePickState.value = null;

    try {
      await bleStore.disconnect();
    } catch {}

    await showToastsSequentially([
      ...toastItems,
      { type: "success", msg: "蓝牙已断开", durationMs: 1500 },
    ]);

    busy.value = false;
    busyDeviceId.value = null;
    busyAction.value = null;
    globalLoading.close();
  }
}

function resetDemoWifiUi() {
  showWifiPopup.value = false;
  wifiPickState.value = null;
  wifiScanning.value = false;
  wifiScanError.value = null;
  usingDemoWifiList.value = false;
}

async function handleDemoAdjustVolume() {
  try {
    const targetVolume = await pickVolume(demoDeviceState.volume);
    demoDeviceState.volume = targetVolume;
    globalToast.success({ msg: `演示：音量已设置为 ${targetVolume}` });
  } catch (e) {
    if (!(e instanceof FlowCancelled)) {
      globalToast.error({ msg: "演示：音量设置失败" });
    }
  } finally {
    showVolumePopup.value = false;
  }
}

async function handleDemoNetworkStatus() {
  const status = {
    connected: demoDeviceState.cloudNetworkConnected,
    ssid: demoDeviceState.cloudNetworkSsid || null,
    rssi: demoDeviceState.cloudNetworkConnected ? -42 : null,
    ip: demoDeviceState.cloudNetworkConnected ? "192.168.1.120" : "-",
  };
  await viewNetworkStatus(status);
  globalToast.info({ msg: "演示：网络状态仅供参考" });
}

async function handleDemoConnectNetwork() {
  try {
    usingDemoWifiList.value = true;
    const ssidPromise = pickWifiSsid();
    wifiScanning.value = true;
    wifiScanError.value = null;

    await new Promise((resolve) => setTimeout(resolve, 400));
    wifiScanning.value = false;

    const ssid = await ssidPromise;
    const password = await promptWifiPassword(ssid);
    if (!password) throw new FlowCancelled();

    globalLoading.loading("演示：设备联网中...");
    await new Promise((resolve) => setTimeout(resolve, 500));
    demoDeviceState.cloudNetworkConnected = true;
    demoDeviceState.cloudNetworkSsid = ssid;
    globalToast.success({ msg: "演示：联网成功" });
  } catch (e: any) {
    if (e instanceof FlowCancelled) {
      return;
    }
    globalToast.error({ msg: e?.message || "演示：联网失败" });
  } finally {
    globalLoading.close();
    resetDemoWifiUi();
  }
}

/** 绑定设备 */
async function bindDevice(deviceId: string) {
  // 检查是否已连接
  if (!bleStore.connected || bleStore.connectedDevice?.deviceId !== deviceId) {
    throw new Error("请先连接该设备");
  }

  try {
    globalLoading.loading("获取设备序列号...");
    // 从蓝牙SDK获取设备序列号
    const { sn } = await bleStore.client.getSn();

    globalLoading.loading("绑定中...");
    await Apis.miniAppDeviceController.bindDevice({
      data: { deviceSn: sn },
    });

    // 绑定成功后立即更新本地状态，驱动按钮切换
    const existed = boundDevices.value.find((bd) => bd.deviceSn === sn);
    if (existed) {
      existed.bluetoothMac = deviceId;
    } else {
      boundDevices.value.push({
        deviceSn: sn,
        bluetoothMac: deviceId,
      });
    }

    // Refresh network status from device via BLE to update card display immediately.
    try {
      await refreshBleSnapshot(deviceId);
    } catch {}
  } catch (error: any) {
    throw error;
  } finally {
    globalLoading.close();
  }
}

async function handleClickBind(item: any) {
  await runWithBleSession(
    { deviceId: item.deviceId, name: item.name },
    "bind",
    async (pushToast) => {
      try {
        await bindDevice(item.deviceId);
        pushToast({ type: "success", msg: "绑定成功" });
      } catch (e: any) {
        pushToast({ type: "error", msg: e?.message || "绑定失败" });
      }
    },
  );
}

async function handleClickNetworkStatus(item: any) {
  await runWithBleSession(
    { deviceId: item.deviceId, name: item.name },
    "netStatus",
    async (pushToast) => {
      try {
        let status: any = null;
        try {
          globalLoading.loading("获取网络状态...");
          status = await refreshBleSnapshot(item.deviceId);
        } finally {
          globalLoading.close();
        }

        // Keep the session alive until the user closes the popup,
        // then `runWithBleSession` will disconnect in its finally.
        await viewNetworkStatus(status || {});
      } catch (e: any) {
        throw new Error(e?.message || "获取网络状态失败");
      }
    },
  );
}

async function handleClickConnectNetwork(item: any) {
  usingDemoWifiList.value = false;
  await runWithBleSession(
    { deviceId: item.deviceId, name: item.name },
    "wifi",
    async (pushToast) => {
      // 先打开 Wi-Fi 弹窗（提供取消），再扫描并填充列表
      const ssidPromise = pickWifiSsid();
      wifiScanning.value = true;
      wifiScanError.value = null;
      try {
        await bleStore.scanWifi();
      } catch (e: any) {
        wifiScanError.value = e?.message || "扫描WiFi失败";
      } finally {
        wifiScanning.value = false;
      }

      if (wifiScanError.value) {
        handleWifiCancel();
        await ssidPromise.catch(() => {});
        pushToast({ type: "error", msg: wifiScanError.value });
        return;
      }

      if (bleStore.wifiList.length === 0) {
        handleWifiCancel();
        await ssidPromise.catch(() => {});
        pushToast({ type: "error", msg: "暂无可连接WiFi" });
        return;
      }

      const ssid = await ssidPromise;
      const password = await promptWifiPassword(ssid);
      if (!password) throw new FlowCancelled();

      let provisionError: any = null;
      try {
        globalLoading.loading("设备联网中...");
        // Compat with Bot's root-shell connection implementation: pass ASCII-only expansion args.
        const ssidForConnect = toBotWifiArg(ssid);
        const passwordForConnect = toBotWifiArg(password);
        await bleStore.provisionWifi(ssidForConnect, passwordForConnect);
      } catch (e: any) {
        provisionError = e;
      } finally {
        globalLoading.close();
      }

      let networkConnected = false;
      try {
        globalLoading.loading("检测网络中...");
        const status = await refreshBleSnapshot(item.deviceId);
        networkConnected = status?.connected === true;
      } catch {
      } finally {
        globalLoading.close();
      }

      if (networkConnected) {
        pushToast({ type: "success", msg: "联网成功" });
      } else if (provisionError) {
        pushToast({
          type: "error",
          msg: provisionError?.message || "配网失败",
        });
      } else {
        pushToast({ type: "error", msg: "设备未联网" });
      }

      if (isAuthenticated.value) {
        userStore.fetchUserInfo();
        await loadBoundDevices();
      }
    },
  );
}

async function handleClickAdjustVolume(item: any) {
  await runWithBleSession(
    { deviceId: item.deviceId, name: item.name },
    "volume",
    async (pushToast) => {
      let currentVolume = 0;
      try {
        globalLoading.loading("获取音量中...");
        const res = await bleStore.client.getVolume();
        currentVolume = clampVolume(res?.volume ?? 0);
      } catch (e: any) {
        pushToast({ type: "error", msg: e?.message || "获取音量失败" });
        return;
      } finally {
        globalLoading.close();
      }

      const targetVolume = await pickVolume(currentVolume);
      try {
        globalLoading.loading("设置音量中...");
        await bleStore.client.setVolume(targetVolume);
        pushToast({ type: "success", msg: `音量已设置为 ${targetVolume}` });
      } catch (e: any) {
        pushToast({ type: "error", msg: e?.message || "设置音量失败" });
      } finally {
        globalLoading.close();
      }
    },
  );
}

function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function handleClickCheckOta(item: any) {
  if (!bleStore.connected || bleStore.connectedDevice?.deviceId !== item.deviceId) {
    try {
      await ensureBleConnected(item);
    } catch (e: any) {
      globalToast.error({ msg: e?.message || "连接失败" });
      return;
    }
  }

  showOtaPopup.value = true;
  otaCheckLoading.value = true;

  try {
    await bleStore.checkOta(true);
  } catch (e: any) {
    globalToast.error({ msg: e?.message || "检查更新失败" });
    showOtaPopup.value = false;
  } finally {
    otaCheckLoading.value = false;
  }
}

async function handleStartOta() {
  if (otaStarting.value || bleStore.otaUpdating) return;

  try {
    otaStarting.value = true;
    await bleStore.startOta();
    globalToast.success({ msg: "开始更新" });
  } catch (e: any) {
    globalToast.error({ msg: e?.message || "启动更新失败" });
  } finally {
    otaStarting.value = false;
  }
}

function closeOtaPopup() {
  if (bleStore.otaUpdating) {
    globalToast.warning({ msg: "更新进行中，请勿关闭" });
    return;
  }
  showOtaPopup.value = false;
}

// ============================================================================
// 蓝牙名称修改
// ============================================================================

/**
 * 验证蓝牙名称
 */
function validateBluetoothName(name: string): { valid: boolean; error?: string } {
  if (!name?.trim()) return { valid: false, error: "名称不能为空" };
  const trimmed = name.trim();
  if (trimmed.length > 20) {
    return { valid: false, error: "名称过长（最大20字符）" };
  }
  if (!/^[a-zA-Z0-9]+$/.test(trimmed)) {
    return { valid: false, error: "名称只能包含英文字母和数字" };
  }
  return { valid: true };
}

/**
 * 处理修改蓝牙名称
 */
async function handleClickRenameBluetooth(item: any) {
  // 1. 确保已连接
  if (!bleStore.connected || bleStore.connectedDevice?.deviceId !== item.deviceId) {
    try {
      await ensureBleConnected(item);
    } catch (e: any) {
      globalToast.error({ msg: e?.message || "连接失败" });
      return;
    }
  }

  // 2. 弹出输入框获取新名称
  let newName: string;
  try {
    newName = await new Promise<string>((resolve, reject) => {
      globalMessage.prompt({
        title: "修改蓝牙名称",
        msg: "请输入新的蓝牙名称（仅支持英文和数字，最多20字符）",
        inputValue: item.name || "",
        inputPlaceholder: "例如: PanBot001",
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        success: (res) => {
          if (res.action === "confirm") {
            resolve(res.value || "");
          } else {
            reject(new FlowCancelled());
          }
        },
        fail: () => reject(new FlowCancelled()),
      });
    });
  } catch (e) {
    if (e instanceof FlowCancelled) return;
    throw e;
  }

  // 3. 前端验证
  const validation = validateBluetoothName(newName);
  if (!validation.valid) {
    globalToast.error({ msg: validation.error || "名称无效" });
    return;
  }

  // 4. 发送命令
  try {
    globalLoading.loading("正在修改名称...");
    await bleStore.client.setBluetoothName(newName.trim());
  } catch (e: any) {
    globalLoading.close();
    globalToast.error({ msg: e?.message || "修改失败" });
    return;
  }

  // 5. 主动断开连接（关键：触发 Bot 执行重命名）
  try {
    await bleStore.disconnect();
  } catch {}

  // 6. 等待设备重启
  globalLoading.loading("设备正在重启...");
  await new Promise(resolve => setTimeout(resolve, 3000));

  // 7. 重新扫描
  globalLoading.loading("重新搜索设备...");
  try {
    await bleStore.scan();
    globalLoading.close();

    // 8. 检查是否找到新名称的设备
    const found = bleStore.devices.some(d => d.name === newName.trim());
    if (found) {
      globalToast.success({ msg: `蓝牙名称已修改为 ${newName.trim()}` });
    } else {
      globalToast.warning({ msg: "名称已修改，请手动刷新设备列表" });
    }
  } catch (e: any) {
    globalLoading.close();
    globalToast.warning({ msg: "设备正在重启，请稍后手动刷新" });
  }
}
</script>

<template>
  <wd-navbar
    custom-style="background-color: transparent !important; border-bottom: none !important;"
    :bordered="false"
    placeholder
    safe-area-inset-top
    left-arrow
    fixed
    @click-left="handleClickLeft"
  >
    <template #title>
      <text style="color: #ffffff; font-size: 16px; font-weight: bold">
        蓝牙
      </text>
    </template>
    <template #left>
      <image
        style="width: 7px; height: 14px"
        src="@/static/icon-arrow-left.png"
        mode="aspectFill"
      />
    </template>
  </wd-navbar>
  <!-- 页面内容 -->
  <view class="content">
    <wd-gap />
    <image
      src="@/static/icon-bluetooth.png"
      mode="widthFix"
      style="width: 130rpx; height: 146rpx"
      @tap="toSearch"
    />
    <wd-gap />
    <wd-text
      v-if="bleStore.scanning"
      text="蓝牙搜索中..."
      size="large"
      custom-style="color:#fff"
    />

    <wd-text
      v-else-if="deviceList.length === 0"
      text="暂无可用设备"
      size="large"
      custom-style="color:#fff"
    />

    <wd-text v-else text="请选择设备" size="large" custom-style="color:#fff" />
    <wd-gap />

    <!-- 定位提示 -->
    <view
      style="
        width: 90%;
        text-align: center;
        margin-bottom: 20rpx;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
      "
    >
      <text style="color: rgba(255, 255, 255, 0.6); font-size: 24rpx">
        提示：需要开启手机定位才能扫描到蓝牙设备
      </text>
      <text style="color: rgba(255, 255, 255, 0.6); font-size: 24rpx">
        如持续无法连接，请退出当前页面，手动关闭手机设备蓝牙后重新打开再进入页面进行蓝牙扫描
      </text>
    </view>

    <view v-if="deviceList.length > 0" class="container">
      <view style="width: 90%">
        <wd-text text="  可用设备" custom-style="color:#fff" />
      </view>
      <wd-gap />

      <!-- 每个设备一个独立卡片 -->
      <view
        v-for="item in deviceList"
        :key="item.deviceId"
        class="gradient-border"
        :class="{ 'demo-border': item.isDemo }"
      >
        <view
          style="
            width: 100%;
            height: 100%;
            background-color: #2c3d68;
            border-radius: 12rpx;
          "
          :class="{ 'demo-inner': item.isDemo }"
        >
          <view
            style="
              display: flex;
              justify-content: space-between;
              align-items: center;
              color: #ffffff;
              padding: 24rpx;
            "
          >
            <view class="device-name-container">
              <view class="device-name-row">
                <text class="device-name">
                  {{ item.name || "未知设备" }}
                </text>
                <text v-if="item.bound" class="device-bound-tag"
                  >（已绑定）</text
                >
              </view>
              <text v-if="item.bound && item.deviceSn" class="device-sn">
                {{ item.deviceSn }}
              </text>
              <view
                v-if="item.bound || item.cloudNetworkConnected || item.cloudNetworkSsid"
                class="device-network"
              >
                <app-icon
                  :name="
                    item.cloudNetworkConnected
                      ? 'i-carbon:wifi'
                      : 'i-carbon:wifi-off'
                  "
                  :color="
                    item.cloudNetworkConnected
                      ? 'rgba(124, 255, 124, 0.9)'
                      : 'rgba(255, 255, 255, 0.7)'
                  "
                />
                <text class="device-network-text">
                  {{
                    item.cloudNetworkConnected
                      ? item.cloudNetworkSsid
                        ? decodeSsidForDisplay(item.cloudNetworkSsid)
                        : "未知WiFi"
                      : item.cloudNetworkSsid
                        ? `未连接，最后连接wifi ${decodeSsidForDisplay(item.cloudNetworkSsid)}`
                        : "未连接"
                  }}
                </text>
              </view>
            </view>

            <!-- <view style="display: flex; align-items: center;gap: 12rpx;">
              <text
                style="font-size: 24rpx"
                :style="{ color: item.connected ? '#7CFF7C' : '#657db3' }"
              >
                {{ item.connected ? "已连接" : "未连接" }}
              </text>
              <app-icon
                :name="item.connected ?'i-carbon:bluetooth' : 'i-carbon:bluetooth-off'"
                :color="item.connected ? '#7CFF7C' : '#657db3'"
              />
            </view> -->

            <wd-button
              size="small"
              :disabled="busy || opsSelecting"
              @click.stop="openOps(item.deviceId)"
            >
              操作
            </wd-button>
          </view>
        </view>
      </view>
    </view>
  </view>
  <wd-action-sheet
    v-model="showOpsSheet"
    :actions="opsActions"
    cancel-text="取消"
    @close="closeOps"
    @select="handleOpsSelect"
  />
  <wd-popup v-model="showNetworkStatusPopup" @close="closeNetworkStatusPopup">
    <view style="padding: 24rpx; width: 650rpx">
      <view style="font-size: 32rpx; font-weight: 600; margin-bottom: 16rpx">
        网络状态
      </view>
      <scroll-view scroll-y style="max-height: 700rpx">
        <view
          v-for="row in networkStatusRows"
          :key="row.id"
          style="
            padding: 20rpx 0;
            border-bottom: 1px solid rgba(0, 0, 0, 0.06);
            display: flex;
            justify-content: space-between;
            gap: 24rpx;
          "
        >
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">{{
            row.label
          }}</text>
          <text
            style="
              font-size: 28rpx;
              color: rgba(0, 0, 0, 0.9);
              text-align: right;
              word-break: break-all;
            "
            >{{ row.value }}</text
          >
        </view>
        <view v-if="networkStatusRows.length === 0" style="padding: 20rpx 0">
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)"
            >暂无数据</text
          >
        </view>
      </scroll-view>
      <view style="margin-top: 20rpx">
        <wd-button block type="info" @click="closeNetworkStatusPopup">
          关闭
        </wd-button>
      </view>
    </view>
  </wd-popup>
  <wd-popup
    v-model="showWifiPopup"
    :close-on-click-modal="false"
    @close="handleWifiCancel"
  >
    <view style="padding: 24rpx; width: 650rpx">
      <view style="font-size: 32rpx; font-weight: 600; margin-bottom: 16rpx">
        选择 Wi-Fi
      </view>
      <scroll-view scroll-y style="max-height: 700rpx">
        <view v-if="wifiScanning" style="padding: 20rpx 0">
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)"
            >扫描 Wi‑Fi 中...</text
          >
        </view>
        <view v-else-if="wifiScanError" style="padding: 20rpx 0">
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">{{
            wifiScanError
          }}</text>
        </view>
        <view v-else-if="wifiListUi.length === 0" style="padding: 20rpx 0">
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)"
            >暂无可连接 Wi‑Fi</text
          >
        </view>
        <template v-else>
          <view
            v-for="(net, idx) in wifiListUi"
            :key="idx"
            style="
              padding: 20rpx 0;
              border-bottom: 1px solid rgba(0, 0, 0, 0.06);
            "
            @click="handleWifiSelectSsid(net.ssid)"
          >
            <text style="font-size: 28rpx">{{
              decodeSsidForDisplay(net.ssid)
            }}</text>
          </view>
        </template>
      </scroll-view>
      <view style="margin-top: 20rpx">
        <wd-button block type="info" @click="handleWifiCancel">
          取消
        </wd-button>
      </view>
    </view>
  </wd-popup>

  <wd-popup
    v-model="showOtaPopup"
    :close-on-click-modal="false"
    @close="closeOtaPopup"
  >
    <view style="padding: 24rpx; width: 650rpx">
      <view style="font-size: 32rpx; font-weight: 600; margin-bottom: 16rpx">
        固件更新
      </view>

      <!-- 检查中 -->
      <view v-if="otaCheckLoading" style="padding: 40rpx 0; text-align: center">
        <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">
          检查更新中...
        </text>
      </view>

      <!-- 更新信息 -->
      <view v-else-if="bleStore.otaInfo" style="padding: 20rpx 0">
        <view style="margin-bottom: 20rpx">
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">
            当前版本：
          </text>
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.9)">
            {{ bleStore.otaInfo.currentVersion.name }} ({{ bleStore.otaInfo.currentVersion.code }})
          </text>
        </view>

        <view v-if="bleStore.otaInfo.hasUpdate" style="margin-bottom: 20rpx">
          <view style="margin-bottom: 12rpx">
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">
              最新版本：
            </text>
            <text style="font-size: 28rpx; color: #4a7dff; font-weight: 600">
              {{ bleStore.otaInfo.versionName }} ({{ bleStore.otaInfo.latestVersion }})
            </text>
          </view>
          <view style="margin-bottom: 12rpx">
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">
              更新大小：
            </text>
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.9)">
              {{ formatFileSize(bleStore.otaInfo.updateSize) }}
            </text>
          </view>
          <view style="margin-bottom: 12rpx;display: flex;flex-direction: column;">
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">
              升级须知：
            </text>
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.9)">
              1. 升级过程中请保持电池电量或插入充电器
            </text>
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.9)">
              2. 升级过程中请不要强行关机
            </text>
          </view>
        </view>

        <view v-else style="padding: 20rpx 0; text-align: center">
          <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.6)">
            当前已是最新版本
          </text>
        </view>

        <!-- 更新进度 -->
        <view v-if="bleStore.otaProgress" style="margin-top: 20rpx">
          <view style="margin-bottom: 12rpx">
            <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.9)">
              {{ bleStore.otaProgress.message }}
            </text>
          </view>
          <view style="margin-bottom: 12rpx">
            <progress
              :percent="bleStore.otaProgress.progress"
              :active="bleStore.otaProgress.phase === 'downloading' || bleStore.otaProgress.phase === 'installing'"
              activeColor="#4a7dff"
              backgroundColor="rgba(0,0,0,0.12)"
              stroke-width="8"
            />
          </view>
          <view style="text-align: center">
            <text style="font-size: 24rpx; color: rgba(0, 0, 0, 0.6)">
              {{ bleStore.otaProgress.progress }}%
            </text>
          </view>
          <view v-if="bleStore.otaProgress.error" style="margin-top: 12rpx">
            <text style="font-size: 24rpx; color: #ff4444">
              错误：{{ bleStore.otaProgress.error }}
            </text>
          </view>
        </view>
      </view>

      <!-- 按钮 -->
      <view style="margin-top: 20rpx; display: flex; gap: 12rpx">
        <!-- 升级完成后的确定按钮 -->
        <wd-button
          v-if="!bleStore.otaUpdating && bleStore.otaProgress && bleStore.otaProgress.phase === 'installing' && bleStore.otaProgress.progress >= 90"
          block
          type="success"
          @click="closeOtaPopup"
        >
          确定
        </wd-button>
        <!-- 普通关闭按钮 -->
        <wd-button
          v-else-if="!bleStore.otaUpdating"
          block
          type="info"
          @click="closeOtaPopup"
        >
          关闭
        </wd-button>
        <!-- 开始更新按钮 -->
        <wd-button
          v-if="bleStore.otaInfo?.hasUpdate && !bleStore.otaUpdating && !bleStore.otaProgress"
          block
          type="primary"
          :disabled="otaStarting"
          @click="handleStartOta"
        >
          {{ otaStarting ? "启动中..." : "开始更新" }}
        </wd-button>
      </view>
    </view>
  </wd-popup>

  <wd-message-box selector="wd-message-box-slot">
    <view
      style="
        margin-bottom: 16rpx;
        display: flex;
        align-items: center;
        justify-content: space-between;
      "
    >
      <text style="font-size: 28rpx; color: rgba(0, 0, 0, 0.85)">当前音量</text>
      <text
        style="font-size: 32rpx; font-weight: 600; color: rgba(0, 0, 0, 0.9)"
        >{{ volumeValue }}</text
      >
    </view>
    <slider
      :value="volumeValue"
      :min="0"
      :max="100"
      :step="1"
      activeColor="#4a7dff"
      backgroundColor="rgba(0,0,0,0.12)"
      blockColor="#4a7dff"
      @changing="handleVolumeSliderChanging"
      @change="handleVolumeSliderChanging"
    />
  </wd-message-box>
</template>

<style>
.container {
  width: 100%;
  display: flex;
  height: 100vh;
  flex-direction: column;
  align-items: center; /* ⬅︎ 水平居中关键 */
}
.title {
  font-size: 36rpx;
  font-weight: bold;
  margin-bottom: 20rpx;
}
.btns button {
  margin: 10rpx 10rpx 10rpx 0;
}
.gradient-border {
  background-image: linear-gradient(90deg, #8048ff 0%, #ff9ab1 100%);
  width: 90%;
  justify-content: center;
  align-items: center;
  display: flex;
  padding: 2rpx;
  border-radius: 12rpx;
  overflow: hidden;
  margin-bottom: 24rpx; /* 卡片之间的间距 */
}
.demo-border {
  /* Demo device: use a different border gradient to make it clearly distinct. */
  background-image: linear-gradient(90deg, #22c55e 0%, #3b82f6 100%);
}
.demo-inner {
  /* Slightly different fill to match the demo border. */
  background-color: #213356;
}
.gradient-border:last-child {
  margin-bottom: 0; /* 最后一个卡片不需要底部间距 */
}
.device-item {
  padding: 15rpx;
  border: 1rpx solid #ccc;
  border-radius: 10rpx;
  margin-bottom: 10rpx;
}
.name {
  font-weight: bold;
}
.device-name-container {
  display: flex;
  flex-direction: column;
  gap: 4rpx;
}
.device-name-row {
  display: flex;
  align-items: baseline;
  gap: 8rpx;
  min-width: 0;
}
.device-name {
  font-size: 36rpx;
  color: #ffffff;
  font-weight: 500;
}
.device-bound-tag {
  font-size: 24rpx;
  color: rgba(255, 255, 255, 0.7);
}
.device-sn {
  font-size: 18rpx;
  color: rgba(255, 255, 255, 0.7);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 400rpx;
}
.device-network {
  font-size: 18rpx;
  color: rgba(255, 255, 255, 0.7);
  display: flex;
  align-items: center;
  gap: 10rpx;
  min-width: 0;
}
.device-network-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 400rpx;
}
.subtitle {
  margin-top: 30rpx;
  font-size: 28rpx;
  font-weight: 500;
}
.wifi-section {
  margin-top: 20rpx;
  display: flex;
  flex-direction: column;
  gap: 15rpx;
}
.divider {
  height: 1px;
  background-color: rgba(255, 255, 255, 0.2); /* 透明白色线 */
  margin: 0 24rpx; /* 左右保持对齐 */
}
.button-container {
  display: flex;
  align-items: center;
  color: #ffffff;
  padding: 24rpx;
  gap: 24rpx; /* 与左右padding一致 */
  border-radius: 12rpx;
}
.button-container :deep(.flex-button) {
  flex: 1;
  min-width: 0;
}
input {
  border: 1rpx solid #ccc;
  border-radius: 8rpx;
  padding: 8rpx;
}

.page-bg {
  position: relative;
  width: 100%;
  height: 100vh;
}
.content {
  width: 100%;
  display: flex;
  height: 100vh;
  flex-direction: column;
  align-items: center; /* ⬅︎ 水平居中关键 */
}
.bg-img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
</style>
