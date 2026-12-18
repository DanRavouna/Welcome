package com.dan.spacecube

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Build
import org.json.JSONObject

/**
 * The weather's "where" (app 1.17, Dan 2026-12-18: the phone's location). Only the approximate location (coarse permission), rounded
 * to 2 decimals (about 1 km) before it reaches the page; the page fetches the forecast itself (Open-Meteo). The newest location Android
 * already has is used; when it is over 30 minutes old a newer one is asked for (Android 11+), and the page is told when it comes.
 */
object WeatherPlace {
    const val permission = Manifest.permission.ACCESS_COARSE_LOCATION
    private const val FRESH_MS = 30 * 60 * 1000L
    @Volatile private var asking = false
    @Volatile private var latest: Location? = null

    fun canRead(ctx: Context) = ctx.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED

    /** {"lat", "lon", "at"} (rounded; "at" = when Android found it, ms), or "" when there is none or no access. */
    @SuppressLint("MissingPermission")
    fun where(activity: MainActivity): String {
        if (!canRead(activity)) return ""
        val lm = activity.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return ""
        var best: Location? = latest
        for (p in listOf(LocationManager.NETWORK_PROVIDER, LocationManager.PASSIVE_PROVIDER)) {
            val l = try { lm.getLastKnownLocation(p) } catch (e: Exception) { null } ?: continue
            if (best == null || l.time > best.time) best = l
        }
        if (best == null || System.currentTimeMillis() - best.time > FRESH_MS) fresh(activity, lm)
        val b = best ?: return ""
        return JSONObject().put("lat", round2(b.latitude)).put("lon", round2(b.longitude)).put("at", b.time).toString()
    }

    private fun round2(v: Double) = Math.round(v * 100) / 100.0

    @SuppressLint("MissingPermission")
    private fun fresh(activity: MainActivity, lm: LocationManager) {
        if (asking || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return
        val on = try { lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) } catch (e: Exception) { false }
        if (!on) return
        asking = true
        try {
            lm.getCurrentLocation(LocationManager.NETWORK_PROVIDER, null, activity.mainExecutor) { l ->
                asking = false
                if (l != null) { latest = l; activity.js("window.weatherWhereChanged && window.weatherWhereChanged()") }
            }
        } catch (e: Exception) { asking = false }
    }
}
