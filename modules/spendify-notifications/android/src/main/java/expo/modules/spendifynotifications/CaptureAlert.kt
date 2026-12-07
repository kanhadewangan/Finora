package expo.modules.spendifynotifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat

private val AMOUNT = Regex("""(?:₹|\brs\.?|\binr)\s?([\d,]+(?:\.\d{1,2})?)""", RegexOption.IGNORE_CASE)

// Tells the user a payment alert was captured, even while Finora is closed. Tapping opens the app,
// which turns it into an expense.
object CaptureAlert {
  private const val CHANNEL = "captures"

  fun show(context: Context, key: String, appName: String, body: String) {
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
