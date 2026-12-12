package com.myapp.app;

import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.PermissionController;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "HealthConnect")
public class HealthConnectPlugin extends Plugin {

    private static final String HC_PACKAGE = "com.google.android.apps.healthdata";

    @PluginMethod
    public void checkAvailability(PluginCall call) {
        int sdkStatus = HealthConnectClient.getSdkStatus(getContext(), HC_PACKAGE);
        JSObject res = new JSObject();
        res.put("sdkStatus", sdkStatus);
        if (sdkStatus == HealthConnectClient.SDK_AVAILABLE) {
            res.put("status", "available");
        } else if (sdkStatus == HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
            res.put("status", "provider_update_required");
        } else {
            res.put("status", "unavailable");
        }
        call.resolve(res);
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        int sdkStatus = HealthConnectClient.getSdkStatus(getContext(), HC_PACKAGE);
        if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
            JSObject res = new JSObject();
            res.put("granted", false);
            res.put("sdkStatus", sdkStatus);
            call.resolve(res);
            return;
        }
        HealthConnectBridge.checkPermissions(getContext(), new HealthConnectBridge.Callback() {
            @Override
            public void onSuccess(JSObject result) {
                call.resolve(result);
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void requestPermissions(PluginCall call) {
        int sdkStatus = HealthConnectClient.getSdkStatus(getContext(), HC_PACKAGE);
        if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is not available on this device (status " + sdkStatus + ").");
            return;
        }
        Intent intent = PermissionController
            .createRequestPermissionResultContract()
            .createIntent(getContext(), HealthConnectBridge.getRequiredPermissions());
        startActivityForResult(call, intent, "handlePermissionsResult");
    }

    @ActivityCallback
    private void handlePermissionsResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        HealthConnectBridge.checkPermissions(getContext(), new HealthConnectBridge.Callback() {
            @Override
            public void onSuccess(JSObject res) {
                call.resolve(res);
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void openHealthConnectSettings(PluginCall call) {
        try {
            Intent intent = new Intent("androidx.health.ACTION_HEALTH_CONNECT_SETTINGS");
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                intent = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
            }
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void openHealthConnectStore(PluginCall call) {
        try {
            Intent intent = new Intent(
                Intent.ACTION_VIEW,
                Uri.parse("market://details?id=" + HC_PACKAGE + "&url=healthconnect%3A%2F%2Fonboarding")
            );
            intent.setPackage("com.android.vending");
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                intent = new Intent(
                    Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=" + HC_PACKAGE)
                );
            }
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    @PluginMethod
    public void readDashboardData(PluginCall call) {
        int sdkStatus = HealthConnectClient.getSdkStatus(getContext(), HC_PACKAGE);
        if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is not available (status " + sdkStatus + ").");
            return;
        }
        int days = call.getInt("days", 7);
        HealthConnectBridge.readDashboardData(getContext(), days, new HealthConnectBridge.Callback() {
            @Override
            public void onSuccess(JSObject result) {
                call.resolve(result);
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }

    @PluginMethod
    public void checkChanges(PluginCall call) {
        int sdkStatus = HealthConnectClient.getSdkStatus(getContext(), HC_PACKAGE);
        if (sdkStatus != HealthConnectClient.SDK_AVAILABLE) {
            call.reject("Health Connect is not available.");
            return;
        }
        String token = call.getString("token", "");
        HealthConnectBridge.checkChanges(getContext(), token, new HealthConnectBridge.Callback() {
            @Override
            public void onSuccess(JSObject result) {
                call.resolve(result);
            }

            @Override
            public void onError(String message) {
                call.reject(message);
            }
        });
    }
}
