package com.myapp.app;

import android.app.AlertDialog;
import android.os.Bundle;
import androidx.appcompat.app.AppCompatActivity;

public class PermissionsRationaleActivity extends AppCompatActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        new AlertDialog.Builder(this)
            .setTitle("Mr.Doc & Health Connect")
            .setMessage(
                "Mr.Doc requests read-only access to your Health Connect heart rate, resting heart rate, " +
                "steps, blood oxygen (SpO2), sleep sessions, calories burned, distance, and blood pressure " +
                "so your Watch Data Dashboard stays up to date and Mr.Doc can help explain your trends. " +
                "Mr.Doc never writes or deletes data in Health Connect."
            )
            .setPositiveButton("Got it", (dialog, which) -> finish())
            .setOnCancelListener(dialog -> finish())
            .show();
    }
}
