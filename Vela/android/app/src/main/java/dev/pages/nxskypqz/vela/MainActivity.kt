package dev.pages.nxskypqz.vela

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import java.util.concurrent.Executors

class MainActivity : AppCompatActivity() {

    private val executor = Executors.newSingleThreadExecutor()
    private lateinit var inputToken: EditText
    private lateinit var btnSync: Button
    private lateinit var btnOpenVela: Button
    private lateinit var txtStatus: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        inputToken = findViewById(R.id.inputToken)
        btnSync = findViewById(R.id.btnSync)
        btnOpenVela = findViewById(R.id.btnOpenVela)
        txtStatus = findViewById(R.id.txtStatus)

        val savedToken = WidgetStore.getSavedToken(this)
        if (savedToken.isNotBlank()) {
            inputToken.setText(savedToken)
            val cached = WidgetStore.getCachedPayload(this)
            if (cached != null) {
                txtStatus.text = "เชื่อมต่อแล้ว • พบตารางเรียน ${cached.slots.size} คาบ"
            }
        }

        btnSync.setOnClickListener {
            val token = WidgetStore.extractToken(inputToken.text.toString())
            performSync(token)
        }

        btnOpenVela.setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(WidgetStore.VELA_WEB_URL)))
        }

        handleDeepLink(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleDeepLink(intent)
    }

    private fun handleDeepLink(intent: Intent?) {
        val data: Uri = intent?.data ?: return
        if (data.scheme == "vela" && data.host == "widget") {
            val token = data.getQueryParameter("token").orEmpty().trim()
            if (token.isNotBlank()) {
                inputToken.setText(token)
                performSync(token)
            }
        }
    }

    private fun performSync(token: String) {
        if (token.isBlank()) {
            txtStatus.text = "กรุณาวางลิงก์ JSON หรือ Token จากหน้าตั้งค่า Vela"
            return
        }
        btnSync.isEnabled = false
        txtStatus.text = "กำลังซิงก์ตารางเรียน..."
        WidgetStore.saveToken(this, token)

        executor.execute {
            val result = WidgetStore.fetchAndCache(applicationContext, token)
            runOnUiThread {
                btnSync.isEnabled = true
                result.onSuccess { payload ->
                    txtStatus.text = "ซิงก์สำเร็จ • พบตารางเรียน ${payload.slots.size} คาบ (อัปเดตวิดเจ็ตแล้ว)"
                    TimetableWidgetProvider.updateAllWidgets(applicationContext)
                }.onFailure { err ->
                    txtStatus.text = "ซิงก์ไม่สำเร็จ: ${err.message ?: "โปรดตรวจสอบลิงก์หรืออินเทอร์เน็ต"}"
                }
            }
        }
    }
}
