package com.freedomstudio.rackit

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Repo.init(applicationContext)
        val ink = android.graphics.Color.parseColor("#040A1E")
        @Suppress("DEPRECATION")
        window.statusBarColor = ink
        @Suppress("DEPRECATION")
        window.navigationBarColor = ink
        setContent {
            RackItTheme { App() }
        }
    }
}
