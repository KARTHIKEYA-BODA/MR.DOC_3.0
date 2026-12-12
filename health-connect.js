/* Health Connect client & Watch Data Dashboard helpers (UMD for browser + Node tests). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory;
  else root.MrDocHealthConnect = factory({
    getPlugin: () => root.Capacitor?.Plugins?.HealthConnect || null,
    getAppPlugin: () => root.Capacitor?.Plugins?.App || null,
    isNative: () => Boolean(root.Capacitor?.isNativePlatform?.() || root.MRDOC_NATIVE_APP),
  });
})(typeof window !== "undefined" ? window : globalThis, function createHealthConnect(deps) {
  "use strict";
  deps = deps || {};

  const EMPTY_VALUE = "—";
  const DEFAULT_POLL_MS = 15000;
  let pollTimer = null;
  let pollingActive = false;
  let lastChangesToken = "";
  let resumeHooked = false;
  let onLiveUpdate = null;

  function plugin() {
    return typeof deps.getPlugin === "function" ? deps.getPlugin() : null;
  }

  function isAvailable() {
    return Boolean(plugin());
  }

  function normalizeWatchData(raw) {
    if (!raw || typeof raw !== "object") return null;
    const numOrNull = (val, decimals = 0) => {
      if (typeof val !== "number" || !Number.isFinite(val)) return null;
      if (decimals <= 0) return Math.round(val);
      const factor = 10 ** decimals;
      return Math.round(val * factor) / factor;
    };
    const cleanStr = (val, max = 120) => (typeof val === "string" ? val.trim().slice(0, max) : "");
    const out = {
      syncedAt: cleanStr(raw.syncedAt, 40),
      sources: Array.isArray(raw.sources)
        ? [...new Set(raw.sources.map(s => cleanStr(s, 60)).filter(Boolean))].slice(0, 8)
        : [],
      dailySteps: Array.isArray(raw.dailySteps)
        ? raw.dailySteps
            .filter(d => d && typeof d.date === "string")
            .slice(-14)
            .map(d => ({ date: cleanStr(d.date, 10), count: numOrNull(d.count) ?? 0 }))
        : [],
    };
    if (raw.heartRate && typeof raw.heartRate === "object") {
      const bpm = numOrNull(raw.heartRate.bpm);
      const minBpm = numOrNull(raw.heartRate.minBpm);
      const maxBpm = numOrNull(raw.heartRate.maxBpm);
      const avgBpm = numOrNull(raw.heartRate.avgBpm);
      if (bpm !== null || avgBpm !== null) {
        out.heartRate = {
          ...(bpm !== null ? { bpm } : {}),
          ...(minBpm !== null ? { minBpm } : {}),
          ...(maxBpm !== null ? { maxBpm } : {}),
          ...(avgBpm !== null ? { avgBpm } : {}),
          timestamp: cleanStr(raw.heartRate.timestamp, 40),
          source: cleanStr(raw.heartRate.source, 60),
        };
      }
    }
    if (raw.restingHeartRate && typeof raw.restingHeartRate === "object") {
      const bpm = numOrNull(raw.restingHeartRate.bpm);
      if (bpm !== null) {
        out.restingHeartRate = {
          bpm,
          timestamp: cleanStr(raw.restingHeartRate.timestamp, 40),
          source: cleanStr(raw.restingHeartRate.source, 60),
        };
      }
    }
    if (raw.steps && typeof raw.steps === "object") {
      const count = numOrNull(raw.steps.count);
      if (count !== null) {
        out.steps = {
          count,
          date: cleanStr(raw.steps.date, 10),
          timestamp: cleanStr(raw.steps.timestamp, 40),
          source: cleanStr(raw.steps.source, 60),
        };
      }
    }
    if (raw.spo2 && typeof raw.spo2 === "object") {
      const percent = numOrNull(raw.spo2.percent, 1);
      if (percent !== null) {
        out.spo2 = {
          percent,
          timestamp: cleanStr(raw.spo2.timestamp, 40),
          source: cleanStr(raw.spo2.source, 60),
        };
      }
    }
    if (raw.sleep && typeof raw.sleep === "object") {
      const minutes = numOrNull(raw.sleep.minutes);
      if (minutes !== null && minutes >= 0) {
        const stages = raw.sleep.stages && typeof raw.sleep.stages === "object"
          ? {
              deep: numOrNull(raw.sleep.stages.deep) || 0,
              light: numOrNull(raw.sleep.stages.light) || 0,
              rem: numOrNull(raw.sleep.stages.rem) || 0,
              awake: numOrNull(raw.sleep.stages.awake) || 0,
            }
          : null;
        out.sleep = {
          minutes,
          startTime: cleanStr(raw.sleep.startTime, 40),
          endTime: cleanStr(raw.sleep.endTime, 40),
          ...(stages ? { stages } : {}),
          source: cleanStr(raw.sleep.source, 60),
        };
      }
    }
    if (raw.calories && typeof raw.calories === "object") {
      const activeKcal = numOrNull(raw.calories.activeKcal);
      const totalKcal = numOrNull(raw.calories.totalKcal);
      if (activeKcal !== null || totalKcal !== null) {
        out.calories = {
          ...(activeKcal !== null ? { activeKcal } : {}),
          ...(totalKcal !== null ? { totalKcal } : {}),
          timestamp: cleanStr(raw.calories.timestamp, 40),
        };
      }
    }
    if (raw.distance && typeof raw.distance === "object") {
      const km = numOrNull(raw.distance.km, 2);
      if (km !== null) {
        out.distance = {
          km,
          timestamp: cleanStr(raw.distance.timestamp, 40),
        };
      }
    }
    if (raw.bloodPressure && typeof raw.bloodPressure === "object") {
      const systolic = numOrNull(raw.bloodPressure.systolic);
      const diastolic = numOrNull(raw.bloodPressure.diastolic);
      if (systolic !== null && diastolic !== null) {
        out.bloodPressure = {
          systolic,
          diastolic,
          timestamp: cleanStr(raw.bloodPressure.timestamp, 40),
          source: cleanStr(raw.bloodPressure.source, 60),
        };
      }
    }
    return out;
  }

  function formatDurationMinutes(totalMinutes) {
    if (typeof totalMinutes !== "number" || !Number.isFinite(totalMinutes) || totalMinutes < 0) return EMPTY_VALUE;
    const mins = Math.round(totalMinutes);
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    if (hrs <= 0) return `${rem}m`;
    return `${hrs}h ${rem}m`;
  }

  function formatRelativeTime(iso) {
    if (!iso) return "";
    const ts = new Date(iso).getTime();
    if (!Number.isFinite(ts)) return "";
    const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (diffSec < 10) return "Just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.round(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.round(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(ts).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  function buildDashboardMetrics(watchData, connected) {
    const data = connected ? normalizeWatchData(watchData) : null;
    const val = (ok, text, unit = "", meta = "") => ({
      hasData: Boolean(ok),
      value: ok ? text : EMPTY_VALUE,
      unit: ok ? unit : "",
      meta: ok ? meta : "No reading synced",
    });

    const hr = data?.heartRate;
    const hrRange = hr && hr.minBpm != null && hr.maxBpm != null ? `Today ${hr.minBpm}–${hr.maxBpm} bpm` : "";
    const hrMeta = [hrRange, hr?.source, formatRelativeTime(hr?.timestamp)].filter(Boolean).join(" · ");

    const rhr = data?.restingHeartRate;
    const rhrMeta = [rhr?.source, formatRelativeTime(rhr?.timestamp)].filter(Boolean).join(" · ");

    const steps = data?.steps;
    const stepsMeta = [steps?.source, "Today total", formatRelativeTime(steps?.timestamp)].filter(Boolean).join(" · ");

    const spo2 = data?.spo2;
    const spo2Meta = [spo2?.source, formatRelativeTime(spo2?.timestamp)].filter(Boolean).join(" · ");

    const slp = data?.sleep;
    const slpStages = slp?.stages
      ? [
          slp.stages.deep ? `Deep ${formatDurationMinutes(slp.stages.deep)}` : "",
          slp.stages.rem ? `REM ${formatDurationMinutes(slp.stages.rem)}` : "",
          slp.stages.light ? `Light ${formatDurationMinutes(slp.stages.light)}` : "",
        ].filter(Boolean).join(" · ")
      : "";
    const slpMeta = [slpStages, slp?.source, formatRelativeTime(slp?.endTime)].filter(Boolean).join(" · ");

    const cal = data?.calories;
    const calNum = cal ? (cal.activeKcal ?? cal.totalKcal) : null;
    const calLabel = cal?.activeKcal != null && cal?.totalKcal != null
      ? `Active · Total ${cal.totalKcal} kcal`
      : (cal?.activeKcal != null ? "Active burned today" : "Total burned today");

    const dist = data?.distance;
    const bp = data?.bloodPressure;
    const bpMeta = [bp?.source, formatRelativeTime(bp?.timestamp)].filter(Boolean).join(" · ");

    return [
      { id: "heartRate", label: "Heart Rate", ...val(hr?.bpm != null, String(hr?.bpm ?? ""), "bpm", hrMeta) },
      { id: "restingHeartRate", label: "Resting Heart Rate", ...val(rhr?.bpm != null, String(rhr?.bpm ?? ""), "bpm", rhrMeta) },
      { id: "steps", label: "Steps Today", ...val(steps?.count != null, Number(steps?.count ?? 0).toLocaleString("en-IN"), "steps", stepsMeta) },
      { id: "spo2", label: "Blood Oxygen (SpO₂)", ...val(spo2?.percent != null, String(spo2?.percent ?? ""), "%", spo2Meta) },
      { id: "sleep", label: "Sleep", ...val(slp?.minutes != null, formatDurationMinutes(slp?.minutes), "", slpMeta) },
      { id: "calories", label: "Calories Burned", ...val(calNum != null, String(calNum ?? ""), "kcal", calLabel) },
      { id: "distance", label: "Distance", ...val(dist?.km != null, String(dist?.km ?? ""), "km", "Today total") },
      { id: "bloodPressure", label: "Blood Pressure", ...val(bp?.systolic != null && bp?.diastolic != null, `${bp?.systolic}/${bp?.diastolic}`, "mmHg", bpMeta) },
    ];
  }

  async function checkStatus() {
    const p = plugin();
    if (!p) {
      return { available: false, status: "web_unsupported", granted: false };
    }
    const avail = await p.checkAvailability();
    if (avail.status !== "available") {
      return { available: false, status: avail.status, granted: false, sdkStatus: avail.sdkStatus };
    }
    const perms = await p.checkPermissions();
    return {
      available: true,
      status: perms.granted ? "connected" : "permission_required",
      granted: Boolean(perms.granted),
      grantedCount: perms.grantedCount || 0,
      totalCount: perms.totalCount || 0,
    };
  }

  async function requestAccess() {
    const p = plugin();
    if (!p) throw new Error("Health Connect is available in the Mr.Doc Android app.");
    const avail = await p.checkAvailability();
    if (avail.status === "provider_update_required") {
      await p.openHealthConnectStore?.();
      return { granted: false, status: "provider_update_required" };
    }
    if (avail.status !== "available") {
      throw new Error("Health Connect is not supported on this device.");
    }
    const res = await p.requestPermissions();
    return { granted: Boolean(res?.granted || (res?.grantedCount || 0) > 0), ...res };
  }

  async function syncNow(days = 7) {
    const p = plugin();
    if (!p) return null;
    const raw = await p.readDashboardData({ days });
    if (raw?.changesToken) lastChangesToken = raw.changesToken;
    return normalizeWatchData(raw);
  }

  async function pollChangesIfAny(days = 7) {
    const p = plugin();
    if (!p) return null;
    if (!lastChangesToken) {
      return syncNow(days);
    }
    const ch = await p.checkChanges({ token: lastChangesToken });
    if (ch?.nextToken) lastChangesToken = ch.nextToken;
    if (ch?.hasChanges || ch?.tokenExpired) {
      return syncNow(days);
    }
    return null;
  }

  function ensureResumeHook() {
    if (resumeHooked) return;
    resumeHooked = true;
    const appPlugin = typeof deps.getAppPlugin === "function" ? deps.getAppPlugin() : null;
    appPlugin?.addListener?.("appStateChange", async ({ isActive }) => {
      if (!isActive || !pollingActive || !onLiveUpdate) return;
      try {
        const updated = await syncNow();
        if (updated) onLiveUpdate(updated);
      } catch (_) {}
    });
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", async () => {
        if (document.visibilityState !== "visible" || !pollingActive || !onLiveUpdate) return;
        try {
          const updated = await pollChangesIfAny();
          if (updated) onLiveUpdate(updated);
        } catch (_) {}
      });
    }
  }

  function startLivePolling(callback, intervalMs = DEFAULT_POLL_MS) {
    onLiveUpdate = callback;
    pollingActive = true;
    ensureResumeHook();
    if (pollTimer) clearInterval(pollTimer);
    if (!isAvailable()) return;
    pollTimer = setInterval(async () => {
      if (!pollingActive || !onLiveUpdate) return;
      try {
        const updated = await pollChangesIfAny();
        if (updated) onLiveUpdate(updated);
      } catch (_) {}
    }, Math.max(5000, intervalMs));
  }

  function stopLivePolling() {
    pollingActive = false;
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  async function openSettings() {
    const p = plugin();
    if (!p?.openHealthConnectSettings) return;
    await p.openHealthConnectSettings();
  }

  return {
    EMPTY_VALUE,
    isAvailable,
    checkStatus,
    requestAccess,
    syncNow,
    pollChangesIfAny,
    startLivePolling,
    stopLivePolling,
    openSettings,
    normalizeWatchData,
    buildDashboardMetrics,
    formatDurationMinutes,
    formatRelativeTime,
  };
});
