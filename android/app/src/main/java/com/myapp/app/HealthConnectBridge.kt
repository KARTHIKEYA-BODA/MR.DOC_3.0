package com.myapp.app

import android.content.Context
import android.content.pm.PackageManager
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.BloodPressureRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.OxygenSaturationRecord
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.request.AggregateRequest
import androidx.health.connect.client.request.ChangesTokenRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import kotlin.math.roundToInt

object HealthConnectBridge {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    @JvmStatic
    val requiredPermissions: Set<String> = setOf(
        HealthPermission.getReadPermission(HeartRateRecord::class),
        HealthPermission.getReadPermission(RestingHeartRateRecord::class),
        HealthPermission.getReadPermission(StepsRecord::class),
        HealthPermission.getReadPermission(OxygenSaturationRecord::class),
        HealthPermission.getReadPermission(SleepSessionRecord::class),
        HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
        HealthPermission.getReadPermission(DistanceRecord::class),
        HealthPermission.getReadPermission(BloodPressureRecord::class),
    )

    interface Callback {
        fun onSuccess(result: JSObject)
        fun onError(message: String)
    }

    private fun appLabel(context: Context, packageName: String?): String {
        if (packageName.isNullOrBlank()) return ""
        return try {
            val pm = context.packageManager
            val info = pm.getApplicationInfo(packageName, 0)
            pm.getApplicationLabel(info)?.toString() ?: packageName
        } catch (_: PackageManager.NameNotFoundException) {
            packageName
        } catch (_: Exception) {
            packageName
        }
    }

    private fun sleepStageName(stage: Int): String = when (stage) {
        SleepSessionRecord.STAGE_TYPE_DEEP -> "deep"
        SleepSessionRecord.STAGE_TYPE_LIGHT -> "light"
        SleepSessionRecord.STAGE_TYPE_REM -> "rem"
        SleepSessionRecord.STAGE_TYPE_AWAKE,
        SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED -> "awake"
        else -> "other"
    }

    @JvmStatic
    fun checkPermissions(context: Context, callback: Callback) {
        scope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                val granted = client.permissionController.getGrantedPermissions()
                val missing = requiredPermissions.filterNot { granted.contains(it) }
                val res = JSObject()
                res.put("granted", missing.isEmpty())
                res.put("grantedCount", requiredPermissions.size - missing.size)
                res.put("totalCount", requiredPermissions.size)
                val grantedArr = JSArray()
                granted.forEach { grantedArr.put(it) }
                res.put("grantedPermissions", grantedArr)
                val missingArr = JSArray()
                missing.forEach { missingArr.put(it) }
                res.put("missingPermissions", missingArr)
                callback.onSuccess(res)
            } catch (e: Exception) {
                callback.onError(e.message ?: "Failed to check Health Connect permissions")
            }
        }
    }

    @JvmStatic
    fun checkChanges(context: Context, token: String?, callback: Callback) {
        scope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                if (token.isNullOrBlank()) {
                    val fresh = client.getChangesToken(
                        ChangesTokenRequest(
                            recordTypes = setOf(
                                HeartRateRecord::class,
                                RestingHeartRateRecord::class,
                                StepsRecord::class,
                                OxygenSaturationRecord::class,
                                SleepSessionRecord::class,
                                ActiveCaloriesBurnedRecord::class,
                                TotalCaloriesBurnedRecord::class,
                                DistanceRecord::class,
                                BloodPressureRecord::class,
                            )
                        )
                    )
                    val out = JSObject()
                    out.put("hasChanges", true)
                    out.put("nextToken", fresh)
                    callback.onSuccess(out)
                    return@launch
                }

                var currentToken: String = token
                var hasChanges = false
                var expired = false
                var pages = 0
                while (pages < 10) {
                    val resp = client.getChanges(currentToken)
                    if (resp.changesTokenExpired) {
                        expired = true
                        break
                    }
                    if (resp.changes.isNotEmpty()) {
                        hasChanges = true
                    }
                    currentToken = resp.nextChangesToken
                    pages++
                    if (!resp.hasMore) break
                }

                if (expired) {
                    val fresh = client.getChangesToken(
                        ChangesTokenRequest(
                            recordTypes = setOf(
                                HeartRateRecord::class,
                                RestingHeartRateRecord::class,
                                StepsRecord::class,
                                OxygenSaturationRecord::class,
                                SleepSessionRecord::class,
                                ActiveCaloriesBurnedRecord::class,
                                TotalCaloriesBurnedRecord::class,
                                DistanceRecord::class,
                                BloodPressureRecord::class,
                            )
                        )
                    )
                    val out = JSObject()
                    out.put("hasChanges", true)
                    out.put("tokenExpired", true)
                    out.put("nextToken", fresh)
                    callback.onSuccess(out)
                    return@launch
                }

                val out = JSObject()
                out.put("hasChanges", hasChanges)
                out.put("tokenExpired", false)
                out.put("nextToken", currentToken)
                callback.onSuccess(out)
            } catch (e: Exception) {
                callback.onError(e.message ?: "Failed to check Health Connect changes")
            }
        }
    }

    @JvmStatic
    fun readDashboardData(context: Context, days: Int, callback: Callback) {
        scope.launch {
            try {
                val client = HealthConnectClient.getOrCreate(context)
                val granted = client.permissionController.getGrantedPermissions()
                val zone = ZoneId.systemDefault()
                val now = Instant.now()
                val todayStart = LocalDate.now(zone).atStartOfDay(zone).toInstant()
                val lookbackDays = days.coerceIn(1, 30)
                val rangeStart = LocalDate.now(zone).minusDays((lookbackDays - 1).toLong()).atStartOfDay(zone).toInstant()
                val recentStart = now.minus(Duration.ofDays(7))
                val sourcesSet = linkedSetOf<String>()

                val result = JSObject()
                result.put("syncedAt", now.toString())

                // 1. Today's aggregated Steps, Calories, Distance, Heart Rate summary
                val aggMetrics = mutableSetOf<androidx.health.connect.client.aggregate.AggregateMetric<*>>()
                if (granted.contains(HealthPermission.getReadPermission(StepsRecord::class))) {
                    aggMetrics.add(StepsRecord.COUNT_TOTAL)
                }
                if (granted.contains(HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class))) {
                    aggMetrics.add(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL)
                }
                if (granted.contains(HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class))) {
                    aggMetrics.add(TotalCaloriesBurnedRecord.ENERGY_TOTAL)
                }
                if (granted.contains(HealthPermission.getReadPermission(DistanceRecord::class))) {
                    aggMetrics.add(DistanceRecord.DISTANCE_TOTAL)
                }
                if (granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class))) {
                    aggMetrics.add(HeartRateRecord.BPM_MIN)
                    aggMetrics.add(HeartRateRecord.BPM_MAX)
                    aggMetrics.add(HeartRateRecord.BPM_AVG)
                }

                var todayAgg: androidx.health.connect.client.aggregate.AggregationResult? = null
                if (aggMetrics.isNotEmpty()) {
                    todayAgg = client.aggregate(
                        AggregateRequest(
                            metrics = aggMetrics,
                            timeRangeFilter = TimeRangeFilter.between(todayStart, now),
                        )
                    )
                    todayAgg.dataOrigins.forEach { origin ->
                        val label = appLabel(context, origin.packageName)
                        if (label.isNotBlank()) sourcesSet.add(label)
                    }
                }

                // Steps today + 7-day daily breakdown
                if (granted.contains(HealthPermission.getReadPermission(StepsRecord::class))) {
                    val stepsToday = todayAgg?.get(StepsRecord.COUNT_TOTAL)
                    if (stepsToday != null) {
                        val stepsObj = JSObject()
                        stepsObj.put("count", stepsToday)
                        stepsObj.put("date", LocalDate.now(zone).toString())
                        stepsObj.put("timestamp", now.toString())
                        val firstOrigin = todayAgg.dataOrigins.firstOrNull()?.packageName
                        if (!firstOrigin.isNullOrBlank()) {
                            stepsObj.put("source", appLabel(context, firstOrigin))
                        }
                        result.put("steps", stepsObj)
                    }

                    val dailySteps = JSArray()
                    for (offset in (lookbackDays - 1) downTo 0) {
                        val day = LocalDate.now(zone).minusDays(offset.toLong())
                        val dStart = day.atStartOfDay(zone).toInstant()
                        val dEnd = if (offset == 0) now else day.plusDays(1).atStartOfDay(zone).toInstant()
                        val dayRes = client.aggregate(
                            AggregateRequest(
                                metrics = setOf(StepsRecord.COUNT_TOTAL),
                                timeRangeFilter = TimeRangeFilter.between(dStart, dEnd),
                            )
                        )
                        val dayObj = JSObject()
                        dayObj.put("date", day.toString())
                        dayObj.put("count", dayRes[StepsRecord.COUNT_TOTAL] ?: 0L)
                        dailySteps.put(dayObj)
                    }
                    result.put("dailySteps", dailySteps)
                }

                // Active & Total Calories
                val activeCal = todayAgg?.get(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL)?.inKilocalories
                val totalCal = todayAgg?.get(TotalCaloriesBurnedRecord.ENERGY_TOTAL)?.inKilocalories
                if (activeCal != null || totalCal != null) {
                    val calObj = JSObject()
                    if (activeCal != null) calObj.put("activeKcal", activeCal.roundToInt())
                    if (totalCal != null) calObj.put("totalKcal", totalCal.roundToInt())
                    calObj.put("timestamp", now.toString())
                    result.put("calories", calObj)
                }

                // Distance
                val distKm = todayAgg?.get(DistanceRecord.DISTANCE_TOTAL)?.inKilometers
                if (distKm != null) {
                    val distObj = JSObject()
                    distObj.put("km", Math.round(distKm * 100.0) / 100.0)
                    distObj.put("timestamp", now.toString())
                    result.put("distance", distObj)
                }

                // 2. Latest Heart Rate + today's min/avg/max
                if (granted.contains(HealthPermission.getReadPermission(HeartRateRecord::class))) {
                    val hrRecords = client.readRecords(
                        ReadRecordsRequest(
                            recordType = HeartRateRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(recentStart, now),
                            ascendingOrder = false,
                            pageSize = 25,
                        )
                    ).records
                    var latestSample: HeartRateRecord.Sample? = null
                    var latestPkg: String? = null
                    for (rec in hrRecords) {
                        for (s in rec.samples) {
                            if (latestSample == null || s.time.isAfter(latestSample.time)) {
                                latestSample = s
                                latestPkg = rec.metadata.dataOrigin.packageName
                            }
                        }
                    }
                    val hrMin = todayAgg?.get(HeartRateRecord.BPM_MIN)
                    val hrMax = todayAgg?.get(HeartRateRecord.BPM_MAX)
                    val hrAvg = todayAgg?.get(HeartRateRecord.BPM_AVG)
                    if (latestSample != null || hrAvg != null) {
                        val hrObj = JSObject()
                        if (latestSample != null) {
                            hrObj.put("bpm", latestSample.beatsPerMinute)
                            hrObj.put("timestamp", latestSample.time.toString())
                            val src = appLabel(context, latestPkg)
                            if (src.isNotBlank()) {
                                hrObj.put("source", src)
                                sourcesSet.add(src)
                            }
                        }
                        if (hrMin != null) hrObj.put("minBpm", hrMin)
                        if (hrMax != null) hrObj.put("maxBpm", hrMax)
                        if (hrAvg != null) hrObj.put("avgBpm", hrAvg)
                        result.put("heartRate", hrObj)
                    }
                }

                // 3. Latest Resting Heart Rate
                if (granted.contains(HealthPermission.getReadPermission(RestingHeartRateRecord::class))) {
                    val rhrRec = client.readRecords(
                        ReadRecordsRequest(
                            recordType = RestingHeartRateRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(rangeStart, now),
                            ascendingOrder = false,
                            pageSize = 5,
                        )
                    ).records.maxByOrNull { it.time }
                    if (rhrRec != null) {
                        val rhrObj = JSObject()
                        rhrObj.put("bpm", rhrRec.beatsPerMinute)
                        rhrObj.put("timestamp", rhrRec.time.toString())
                        val src = appLabel(context, rhrRec.metadata.dataOrigin.packageName)
                        if (src.isNotBlank()) {
                            rhrObj.put("source", src)
                            sourcesSet.add(src)
                        }
                        result.put("restingHeartRate", rhrObj)
                    }
                }

                // 4. Latest Oxygen Saturation (SpO2)
                if (granted.contains(HealthPermission.getReadPermission(OxygenSaturationRecord::class))) {
                    val spo2Rec = client.readRecords(
                        ReadRecordsRequest(
                            recordType = OxygenSaturationRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(rangeStart, now),
                            ascendingOrder = false,
                            pageSize = 10,
                        )
                    ).records.maxByOrNull { it.time }
                    if (spo2Rec != null) {
                        val spo2Obj = JSObject()
                        spo2Obj.put("percent", Math.round(spo2Rec.percentage.value * 10.0) / 10.0)
                        spo2Obj.put("timestamp", spo2Rec.time.toString())
                        val src = appLabel(context, spo2Rec.metadata.dataOrigin.packageName)
                        if (src.isNotBlank()) {
                            spo2Obj.put("source", src)
                            sourcesSet.add(src)
                        }
                        result.put("spo2", spo2Obj)
                    }
                }

                // 5. Latest Sleep Session
                if (granted.contains(HealthPermission.getReadPermission(SleepSessionRecord::class))) {
                    val sleepRec = client.readRecords(
                        ReadRecordsRequest(
                            recordType = SleepSessionRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(rangeStart, now),
                            ascendingOrder = false,
                            pageSize = 5,
                        )
                    ).records.maxByOrNull { it.endTime }
                    if (sleepRec != null) {
                        val totalMinutes = Duration.between(sleepRec.startTime, sleepRec.endTime).toMinutes()
                        val sleepObj = JSObject()
                        sleepObj.put("minutes", totalMinutes)
                        sleepObj.put("startTime", sleepRec.startTime.toString())
                        sleepObj.put("endTime", sleepRec.endTime.toString())
                        val stagesMap = linkedMapOf<String, Long>()
                        for (st in sleepRec.stages) {
                            val key = sleepStageName(st.stage)
                            val mins = Duration.between(st.startTime, st.endTime).toMinutes()
                            stagesMap[key] = (stagesMap[key] ?: 0L) + mins
                        }
                        if (stagesMap.isNotEmpty()) {
                            val stObj = JSObject()
                            stagesMap.forEach { (k, v) -> stObj.put(k, v) }
                            sleepObj.put("stages", stObj)
                        }
                        val src = appLabel(context, sleepRec.metadata.dataOrigin.packageName)
                        if (src.isNotBlank()) {
                            sleepObj.put("source", src)
                            sourcesSet.add(src)
                        }
                        result.put("sleep", sleepObj)
                    }
                }

                // 6. Latest Blood Pressure
                if (granted.contains(HealthPermission.getReadPermission(BloodPressureRecord::class))) {
                    val bpRec = client.readRecords(
                        ReadRecordsRequest(
                            recordType = BloodPressureRecord::class,
                            timeRangeFilter = TimeRangeFilter.between(rangeStart, now),
                            ascendingOrder = false,
                            pageSize = 5,
                        )
                    ).records.maxByOrNull { it.time }
                    if (bpRec != null) {
                        val bpObj = JSObject()
                        bpObj.put("systolic", bpRec.systolic.inMillimetersOfMercury.roundToInt())
                        bpObj.put("diastolic", bpRec.diastolic.inMillimetersOfMercury.roundToInt())
                        bpObj.put("timestamp", bpRec.time.toString())
                        val src = appLabel(context, bpRec.metadata.dataOrigin.packageName)
                        if (src.isNotBlank()) {
                            bpObj.put("source", src)
                            sourcesSet.add(src)
                        }
                        result.put("bloodPressure", bpObj)
                    }
                }

                // Fresh changes token for incremental live polling
                val nextToken = client.getChangesToken(
                    ChangesTokenRequest(
                        recordTypes = setOf(
                            HeartRateRecord::class,
                            RestingHeartRateRecord::class,
                            StepsRecord::class,
                            OxygenSaturationRecord::class,
                            SleepSessionRecord::class,
                            ActiveCaloriesBurnedRecord::class,
                            TotalCaloriesBurnedRecord::class,
                            DistanceRecord::class,
                            BloodPressureRecord::class,
                        )
                    )
                )
                result.put("changesToken", nextToken)

                val sourcesArr = JSArray()
                sourcesSet.forEach { sourcesArr.put(it) }
                result.put("sources", sourcesArr)

                callback.onSuccess(result)
            } catch (e: Exception) {
                callback.onError(e.message ?: "Failed to read Health Connect data")
            }
        }
    }
}
