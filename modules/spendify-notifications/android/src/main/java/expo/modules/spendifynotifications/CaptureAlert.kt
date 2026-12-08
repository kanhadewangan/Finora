package expo.modules.spendifynotifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject

// Same wordings as MONEY in SmsReader: ₹ / Rs / INR, or bank SMS "debited by/for 85.0".
private val AMOUNT =
  Regex("""(?:₹|\brs\.?|\binr|debited (?:by|for))\s?([\d,]+(?:\.\d{1,2})?)""", RegexOption.IGNORE_CASE)

// Tells the user a payment alert was captured, even while Finora is closed. Tapping opens the app,
// which turns it into an expense.
object CaptureAlert {
  private const val CHANNEL = "captures"
  private const val HISTORY = "alerted"
  private const val SAME_CONTENT_MS = 10 * 60_000L // an app re-posting/updating the same alert
  private const val KEEP_MS = 7 * 24 * 3_600_000L

  // Alert history kept apart from the pending queue (which the app empties on every drain), keyed
  // by both the alert key and its content, so redelivered or updated alerts don't notify twice.
  @Synchronized
  private fun isNew(context: Context, key: String, content: String, now: Long): Boolean {
    val prefs = context.getSharedPreferences("spendify_notifications", Context.MODE_PRIVATE)
    val seen = JSONObject(prefs.getString(HISTORY, "{}") ?: "{}")
    seen.keys().asSequence().toList().forEach { if (now - seen.getLong(it) > KEEP_MS) seen.remove(it) }
    val fresh = !seen.has(key) && !(seen.has(content) && now - seen.getLong(content) < SAME_CONTENT_MS)
    seen.put(key, now).put(content, now)
    prefs.edit().putString(HISTORY, seen.toString()).apply()
    return fresh
  }

  fun show(context: Context, key: String, packageName: String, appName: String, title: String, text: String) {
    val body = "$title $text"
    if (!isNew(context, key, "content:$packageName|$title|$text", System.currentTimeMillis())) return
    val manager = NotificationManagerCompat.from(context)
    if (!manager.areNotificationsEnabled()) return // includes POST_NOTIFICATIONS not granted
    if (Build.VERSION.SDK_INT >= 26) {
      context.getSystemService(NotificationManager::class.java).createNotificationChannel(
        NotificationChannel(CHANNEL, "Captured payments", NotificationManager.IMPORTANCE_DEFAULT)
      )
    }
    val amount = AMOUNT.find(body)?.groupValues?.get(1)
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val notification = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.ic_stat_capture)
      .setColor(0xFF3D72F5.toInt()) // brand blue behind the icon where the launcher shows it
      .setContentTitle(if (amount != null) "₹$amount spend captured" else "Payment captured")
      .setContentText("From $appName. Tap to see it in Finora.")
      .setAutoCancel(true)
      .apply {
        if (open != null) {
          setContentIntent(PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE))
        }
      }
      .build()
    try {
      manager.notify(key.hashCode(), notification)
    } catch (e: SecurityException) {
      // Permission revoked between the check and the post; skip silently.
    }
  }
}
