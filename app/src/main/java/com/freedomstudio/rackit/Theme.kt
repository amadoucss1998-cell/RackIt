package com.freedomstudio.rackit

import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

// Palette: Liberian flag colours. Deep navy background (from the flag's blue canton),
// flag red and blue for the brand, white for text and the lone star. Mint for money, gold for ratings.
val Ink = Color(0xFF040A1E)
val Ink2 = Color(0xFF0A1534)
val Ink3 = Color(0xFF122048)
val FlagBlue = Color(0xFF002868)   // official flag blue
val FlagRed = Color(0xFFBF0A30)    // official flag red
val LibBlue = Color(0xFF1D4ED8)    // brighter flag blue for buttons on navy
val LibBlueLight = Color(0xFF7FA2FF)
val LibRed = Color(0xFFE11D3C)     // brighter flag red for buttons on navy
val LibRedLight = Color(0xFFFF6B80)
val Amber = Color(0xFFF59E0B)
val Mint = Color(0xFF2DD4BF)
val Sky = Color(0xFF38BDF8)
val Rose = Color(0xFFF43F5E)
val TextHi = Color(0xFFF8F8FC)
val TextMid = Color(0xE6FFFFFF)
val TextLo = Color(0xB8FFFFFF)
val Stroke = Color(0x24FFFFFF)

val Sunset: Brush get() = Brush.linearGradient(listOf(LibBlue, LibRed, LibBlue))
val SunsetV: Brush get() = Brush.verticalGradient(listOf(LibBlue, LibRed))
val MintGrad: Brush get() = Brush.linearGradient(listOf(Color(0xFF10B981), Mint, Sky))

val Jakarta = FontFamily(
    Font(R.font.jakarta_regular, FontWeight.Normal),
    Font(R.font.jakarta_medium, FontWeight.Medium),
    Font(R.font.jakarta_semibold, FontWeight.SemiBold),
    Font(R.font.jakarta_bold, FontWeight.Bold),
    Font(R.font.jakarta_extrabold, FontWeight.ExtraBold),
)

private val base = Typography()

private val RackItType = Typography(
    displayLarge = base.displayLarge.copy(fontFamily = Jakarta, fontWeight = FontWeight.ExtraBold),
    displayMedium = base.displayMedium.copy(fontFamily = Jakarta, fontWeight = FontWeight.ExtraBold),
    displaySmall = base.displaySmall.copy(fontFamily = Jakarta, fontWeight = FontWeight.ExtraBold),
    headlineLarge = base.headlineLarge.copy(fontFamily = Jakarta, fontWeight = FontWeight.ExtraBold),
    headlineMedium = base.headlineMedium.copy(fontFamily = Jakarta, fontWeight = FontWeight.Bold),
    headlineSmall = base.headlineSmall.copy(fontFamily = Jakarta, fontWeight = FontWeight.Bold),
    titleLarge = base.titleLarge.copy(fontFamily = Jakarta, fontWeight = FontWeight.Bold),
    titleMedium = base.titleMedium.copy(fontFamily = Jakarta, fontWeight = FontWeight.SemiBold),
    titleSmall = base.titleSmall.copy(fontFamily = Jakarta, fontWeight = FontWeight.SemiBold),
    bodyLarge = base.bodyLarge.copy(fontFamily = Jakarta, fontWeight = FontWeight.Medium, fontSize = 17.sp, lineHeight = 25.sp),
    bodyMedium = base.bodyMedium.copy(fontFamily = Jakarta, fontWeight = FontWeight.Medium, fontSize = 15.sp, lineHeight = 22.sp),
    bodySmall = base.bodySmall.copy(fontFamily = Jakarta, fontWeight = FontWeight.Medium, fontSize = 13.5.sp, lineHeight = 19.sp),
    labelLarge = base.labelLarge.copy(fontFamily = Jakarta, fontWeight = FontWeight.SemiBold),
    labelMedium = base.labelMedium.copy(fontFamily = Jakarta, fontWeight = FontWeight.SemiBold, fontSize = 13.sp),
    labelSmall = base.labelSmall.copy(fontFamily = Jakarta, fontWeight = FontWeight.SemiBold, fontSize = 12.sp),
)

@Composable
fun RackItTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = LibBlue, onPrimary = Color.White,
            primaryContainer = FlagBlue, onPrimaryContainer = TextHi,
            secondary = LibRed, onSecondary = Color.White,
            tertiary = Amber, onTertiary = Color.Black,
            background = Ink, onBackground = TextHi,
            surface = Ink2, onSurface = TextHi,
            surfaceVariant = Ink3, onSurfaceVariant = TextMid,
            surfaceContainer = Ink2, surfaceContainerHigh = Ink3, surfaceContainerHighest = Color(0xFF1A2A5A),
            outline = Color(0x33FFFFFF), outlineVariant = Stroke,
            error = Rose, onError = Color.White,
        ),
        typography = RackItType,
    ) {
        // Default text colour is white everywhere (without this, plain Text() renders black on the dark background).
        CompositionLocalProvider(LocalContentColor provides TextHi, content = content)
    }
}
