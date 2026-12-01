package com.freedomstudio.rackit

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.View
import android.webkit.WebView
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke as DrawStroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.random.Random

// ---------- Motion helpers ----------

/** Press-to-shrink spring animation + click, no ripple. */
@SuppressLint("ModifierFactoryUnreferencedReceiver")
@Composable
fun Modifier.bouncy(enabled: Boolean = true, onClick: () -> Unit): Modifier {
    val source = remember { MutableInteractionSource() }
    val pressed by source.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.95f else 1f,
        animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
        label = "bouncy",
    )
    return this
        .graphicsLayer {
            scaleX = scale
            scaleY = scale
        }
        .clickable(interactionSource = source, indication = null, enabled = enabled, onClick = onClick)
}

/** Fades and slides content up, delayed by its position in a list. */
@Composable
fun StaggerIn(index: Int, content: @Composable () -> Unit) {
    val anim = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay((index.coerceAtMost(10) * 60).toLong())
        anim.animateTo(1f, tween(500, easing = FastOutSlowInEasing))
    }
    Box(
        Modifier.graphicsLayer {
            alpha = anim.value
            translationY = (1f - anim.value) * 70f
        },
    ) { content() }
}

// ---------- Surfaces ----------

@Composable
fun GlassCard(
    modifier: Modifier = Modifier,
    onClick: (() -> Unit)? = null,
    padding: Dp = 16.dp,
    corner: Dp = 24.dp,
    highlight: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) {
    val shape = RoundedCornerShape(corner)
    val clickMod = if (onClick != null) Modifier.bouncy(onClick = onClick) else Modifier
    Column(
        modifier
            .then(clickMod)
            .clip(shape)
            .background(Brush.verticalGradient(listOf(Color(0xFF0F1E48), Color(0xFF0A1636))))
            .border(1.dp, if (highlight) Brush.linearGradient(listOf(LibBlue, LibRed, LibBlue)) else SolidColor(Stroke), shape)
            .padding(padding),
        content = content,
    )
}

/** Soft animated colour blobs behind a screen. */
@Composable
fun AnimatedBackdrop(modifier: Modifier = Modifier) {
    val t = rememberInfiniteTransition(label = "backdrop")
    val a by t.animateFloat(0f, 1f, infiniteRepeatable(tween(9000, easing = LinearEasing), RepeatMode.Reverse), label = "a")
    val b by t.animateFloat(0f, 1f, infiniteRepeatable(tween(13000, easing = LinearEasing), RepeatMode.Reverse), label = "b")
    Canvas(modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height
        fun blob(c: Color, x: Float, y: Float, r: Float) {
            drawCircle(
                brush = Brush.radialGradient(listOf(c.copy(alpha = 0.16f), Color.Transparent), center = Offset(x, y), radius = r),
                radius = r, center = Offset(x, y),
            )
        }
        blob(LibBlue, w * (0.15f + 0.25f * a), h * (0.12f + 0.08f * b), w * 0.75f)
        blob(LibRed, w * (0.95f - 0.3f * b), h * (0.30f + 0.10f * a), w * 0.65f)
        blob(LibBlueLight, w * (0.30f + 0.4f * b), h * (0.85f - 0.1f * a), w * 0.6f)
    }
}

// ---------- Buttons ----------

@Composable
fun GradientButton(
    text: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    colors: List<Color> = listOf(LibBlue, LibRed, LibBlue),
    height: Dp = 56.dp,
    onClick: () -> Unit,
) {
    val t = rememberInfiniteTransition(label = "btn")
    val shift by t.animateFloat(0f, 900f, infiniteRepeatable(tween(3200, easing = LinearEasing), RepeatMode.Reverse), label = "shift")
    val shape = RoundedCornerShape(18.dp)
    val brush = if (enabled) Brush.linearGradient(colors, start = Offset(shift - 600f, 0f), end = Offset(shift + 300f, 300f))
    else SolidColor(Color(0xFF1A2A5A))
    Box(
        modifier
            .height(height)
            .bouncy(enabled = enabled, onClick = onClick)
            .clip(shape)
            .background(brush),
        contentAlignment = Alignment.Center,
    ) {
        Text(text, color = if (enabled) Color.White else TextLo, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, maxLines = 1)
    }
}

@Composable
fun GhostButton(text: String, modifier: Modifier = Modifier, color: Color = TextHi, height: Dp = 52.dp, onClick: () -> Unit) {
    val shape = RoundedCornerShape(16.dp)
    Box(
        modifier
            .height(height)
            .bouncy(onClick = onClick)
            .clip(shape)
            .background(Color(0x0FFFFFFF))
            .border(1.dp, Color(0x26FFFFFF), shape)
            .padding(horizontal = 16.dp),
        contentAlignment = Alignment.Center,
    ) { Text(text, color = color, fontWeight = FontWeight.SemiBold, maxLines = 1) }
}

@Composable
fun CircleIconButton(icon: androidx.compose.ui.graphics.vector.ImageVector, desc: String, onClick: () -> Unit) {
    Box(
        Modifier
            .size(44.dp)
            .bouncy(onClick = onClick)
            .clip(CircleShape)
            .background(Color(0x14FFFFFF))
            .border(1.dp, Stroke, CircleShape),
        contentAlignment = Alignment.Center,
    ) { Icon(icon, contentDescription = desc, tint = TextHi) }
}

// ---------- Bars & headers ----------

@Composable
fun TopBar(title: String, onBack: () -> Unit, action: (@Composable () -> Unit)? = null) {
    Row(
        Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CircleIconButton(Icons.AutoMirrored.Filled.ArrowBack, "Back", onBack)
        Spacer(Modifier.width(14.dp))
        Text(
            title,
            style = MaterialTheme.typography.titleLarge,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f),
        )
        if (action != null) action()
    }
}

@Composable
fun SectionHeader(title: String, action: String? = null, onAction: () -> Unit = {}) {
    Row(Modifier.fillMaxWidth().padding(top = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
        if (action != null) {
            Text(action, color = LibRedLight, style = MaterialTheme.typography.labelLarge, modifier = Modifier.bouncy(onClick = onAction).padding(6.dp))
        }
    }
}

/** "Rack" in white + "It" in flag red. */
@Composable
fun BrandWordmark(style: androidx.compose.ui.text.TextStyle, modifier: Modifier = Modifier) {
    Text(
        androidx.compose.ui.text.buildAnnotatedString {
            pushStyle(androidx.compose.ui.text.SpanStyle(color = Color.White, fontWeight = FontWeight.ExtraBold))
            append("Rack")
            pop()
            pushStyle(androidx.compose.ui.text.SpanStyle(color = LibRedLight, fontWeight = FontWeight.ExtraBold))
            append("It")
            pop()
        },
        style = style,
        modifier = modifier,
    )
}

@OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
@Composable
fun GradientText(text: String, style: androidx.compose.ui.text.TextStyle, modifier: Modifier = Modifier) {
    Text(text, style = style.copy(brush = Brush.linearGradient(listOf(LibRedLight, Color.White, LibBlueLight))), modifier = modifier)
}

// ---------- Chips & selectors ----------

@Composable
fun HChip(label: String, selected: Boolean, onClick: () -> Unit) {
    val bg by animateColorAsState(if (selected) LibRed else Color(0x12FFFFFF), tween(250), label = "chipbg")
    val fg by animateColorAsState(if (selected) Color.White else TextMid, tween(250), label = "chipfg")
    Box(
        Modifier
            .bouncy(onClick = onClick)
            .clip(RoundedCornerShape(50))
            .background(bg)
            .border(1.dp, if (selected) Color.Transparent else Stroke, RoundedCornerShape(50))
            .padding(horizontal = 16.dp, vertical = 10.dp),
    ) { Text(label, color = fg, style = MaterialTheme.typography.labelLarge, maxLines = 1) }
}

@Composable
fun ChipRow(options: List<String>, selected: String, contentPadding: PaddingValues = PaddingValues(0.dp), onSelect: (String) -> Unit) {
    LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp), contentPadding = contentPadding) {
        items(options) { o -> HChip(o, o == selected) { onSelect(o) } }
    }
}

/** Two-or-more option switch with a sliding gradient indicator. */
@Composable
fun Segmented(options: List<String>, selected: Int, onSelect: (Int) -> Unit) {
    val shape = RoundedCornerShape(18.dp)
    BoxWithConstraints(
        Modifier.fillMaxWidth().height(50.dp).clip(shape).background(Color(0x12FFFFFF)).border(1.dp, Stroke, shape).padding(4.dp),
    ) {
        val itemW = maxWidth / options.size
        val x by animateDpAsState(itemW * selected, spring(dampingRatio = 0.75f, stiffness = Spring.StiffnessMediumLow), label = "seg")
        Box(
            Modifier.offset(x = x).width(itemW).fillMaxHeight().clip(RoundedCornerShape(14.dp))
                .background(Brush.linearGradient(listOf(LibBlue, LibRed))),
        )
        Row(Modifier.fillMaxSize()) {
            options.forEachIndexed { i, o ->
                Box(
                    Modifier.weight(1f).fillMaxHeight().clickable(
                        interactionSource = remember { MutableInteractionSource() }, indication = null,
                    ) { onSelect(i) },
                    contentAlignment = Alignment.Center,
                ) {
                    Text(o, color = if (i == selected) Color.White else TextMid, style = MaterialTheme.typography.labelLarge, maxLines = 1)
                }
            }
        }
    }
}

@Composable
fun CurrencyToggle() {
    val lrd = Repo.currency == "LRD"
    val shape = RoundedCornerShape(50)
    Row(
        Modifier.bouncy { Repo.toggleCurrency() }.clip(shape).background(Color(0x14FFFFFF)).border(1.dp, Stroke, shape).padding(3.dp),
    ) {
        listOf("L$" to lrd, "US$" to !lrd).forEach { (label, on) ->
            val bg by animateColorAsState(if (on) LibRed else Color.Transparent, tween(250), label = "cur")
            Text(
                label,
                color = if (on) Color.White else TextMid,
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.Bold,
                modifier = Modifier.clip(shape).background(bg).padding(horizontal = 10.dp, vertical = 5.dp),
            )
        }
    }
}

// ---------- Inputs ----------

@Composable
fun HustleField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    modifier: Modifier = Modifier,
    placeholder: String? = null,
    singleLine: Boolean = true,
    minLines: Int = 1,
    keyboard: KeyboardType = KeyboardType.Text,
    password: Boolean = false,
    prefix: String? = null,
    leading: (@Composable () -> Unit)? = null,
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label) },
        placeholder = if (placeholder != null) {
            { Text(placeholder, color = TextLo) }
        } else {
            null
        },
        modifier = modifier.fillMaxWidth(),
        singleLine = singleLine,
        minLines = minLines,
        shape = RoundedCornerShape(16.dp),
        keyboardOptions = KeyboardOptions(keyboardType = keyboard),
        visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
        prefix = if (prefix != null) {
            { Text(prefix, color = TextMid) }
        } else {
            null
        },
        leadingIcon = leading,
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = LibRed,
            unfocusedBorderColor = Color(0x26FFFFFF),
            focusedLabelColor = LibRed,
            unfocusedLabelColor = TextLo,
            cursorColor = LibRed,
            focusedContainerColor = Color(0x0AFFFFFF),
            unfocusedContainerColor = Color(0x0AFFFFFF),
        ),
    )
}

@Composable
fun FieldLabel(text: String) {
    Text(text, style = MaterialTheme.typography.titleSmall, color = TextMid, modifier = Modifier.padding(top = 4.dp))
}

// ---------- People ----------

private val avatarGradients = listOf(
    listOf(LibBlue, LibRed), listOf(LibRed, Amber), listOf(Sky, LibBlue), listOf(Mint, Sky),
    listOf(LibRed, Color(0xFF9E0B24)), listOf(Color(0xFF6366F1), Mint),
)

@Composable
fun Avatar(name: String, size: Dp = 52.dp, photo: String? = null, ring: Boolean = false) {
    val img = rememberPhoto(photo)
    val initials = name.split(" ").filter { it.isNotBlank() }.take(2).joinToString("") { it.first().uppercase() }.ifBlank { "?" }
    val grad = avatarGradients[(name.hashCode() and 0x7fffffff) % avatarGradients.size]
    val ringMod = if (ring) Modifier.border(2.5.dp, Brush.linearGradient(listOf(LibBlue, LibRed, LibBlue)), CircleShape).padding(4.dp) else Modifier
    Box(Modifier.size(size).then(ringMod).clip(CircleShape).background(Brush.linearGradient(grad)), contentAlignment = Alignment.Center) {
        if (img != null) {
            Image(img, contentDescription = name, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
        } else {
            Text(initials, color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = (size.value * 0.34f).sp)
        }
    }
}

@Composable
fun StatusPill(text: String, color: Color) {
    Text(
        text,
        color = lerp(color, Color.White, 0.45f),
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.Bold,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(color.copy(alpha = 0.22f)).padding(horizontal = 10.dp, vertical = 4.dp),
    )
}

fun statusColor(status: String): Color = when (status) {
    "Confirmed", "Open", "Active" -> Mint
    "Assigned" -> Sky
    "Completed", "Done" -> LibBlue
    else -> Rose
}

@Composable
fun UrgentBadge() {
    val t = rememberInfiniteTransition(label = "urgent")
    val s by t.animateFloat(1f, 1.12f, infiniteRepeatable(tween(650), RepeatMode.Reverse), label = "s")
    val a by t.animateFloat(0.6f, 1f, infiniteRepeatable(tween(650), RepeatMode.Reverse), label = "a")
    Text(
        "🔥 NOW",
        color = Color.White,
        style = MaterialTheme.typography.labelMedium,
        fontWeight = FontWeight.ExtraBold,
        modifier = Modifier
            .scale(s)
            .graphicsLayer { alpha = a }
            .clip(RoundedCornerShape(50))
            .background(Brush.linearGradient(listOf(Rose, Amber)))
            .padding(horizontal = 9.dp, vertical = 3.dp),
    )
}

// ---------- Numbers ----------

/** Counts up from 0 to [value] and shows it formatted as money. */
@Composable
fun AnimatedMoney(usd: Int, style: androidx.compose.ui.text.TextStyle, color: Color = TextHi) {
    val anim = remember { Animatable(0f) }
    LaunchedEffect(usd, Repo.currency) {
        anim.snapTo(0f)
        anim.animateTo(usd.toFloat(), tween(1400, easing = FastOutSlowInEasing))
    }
    Text(Repo.money(anim.value.toInt()), style = style, color = color)
}

@Composable
fun ScoreRing(score: Int, size: Dp = 150.dp) {
    val anim = remember { Animatable(0f) }
    LaunchedEffect(score) { anim.animateTo(score / 100f, tween(1600, easing = FastOutSlowInEasing)) }
    Box(Modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = 14.dp.toPx()
            val inset = stroke / 2
            val arcSize = Size(this.size.width - stroke, this.size.height - stroke)
            drawArc(
                color = Color(0x14FFFFFF), startAngle = -90f, sweepAngle = 360f, useCenter = false,
                topLeft = Offset(inset, inset), size = arcSize, style = DrawStroke(stroke, cap = StrokeCap.Round),
            )
            drawArc(
                brush = Brush.sweepGradient(listOf(LibBlueLight, Color.White, LibRed, LibBlueLight)),
                startAngle = -90f, sweepAngle = 360f * anim.value, useCenter = false,
                topLeft = Offset(inset, inset), size = arcSize, style = DrawStroke(stroke, cap = StrokeCap.Round),
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("${(anim.value * 100).toInt()}", style = MaterialTheme.typography.displaySmall, color = TextHi)
            Text("HUSTLE SCORE", style = MaterialTheme.typography.labelSmall, color = TextLo)
        }
    }
}

// ---------- Celebration ----------

private class ConfettiPiece(val x: Float, val y: Float, val speed: Float, val drift: Float, val spin: Float, val color: Color, val w: Float)

@Composable
fun Confetti(modifier: Modifier = Modifier) {
    val colors = listOf(LibBlue, LibRed, Amber, Mint, Sky, Color.White)
    val pieces = remember {
        List(110) {
            ConfettiPiece(
                x = Random.nextFloat(), y = -Random.nextFloat() * 0.5f, speed = 0.8f + Random.nextFloat() * 0.9f,
                drift = (Random.nextFloat() - 0.5f) * 0.3f, spin = Random.nextFloat() * 4f - 2f,
                color = colors[Random.nextInt(colors.size)], w = 10f + Random.nextFloat() * 12f,
            )
        }
    }
    val p = remember { Animatable(0f) }
    LaunchedEffect(Unit) { p.animateTo(1f, tween(3200, easing = LinearEasing)) }
    Canvas(modifier.fillMaxSize()) {
        val prog = p.value
        val fade = if (prog > 0.75f) (1f - prog) / 0.25f else 1f
        pieces.forEach { c ->
            val x = (c.x + c.drift * prog) * size.width
            val y = (c.y + prog * c.speed * 1.4f) * size.height
            if (y > -40f && y < size.height + 40f) {
                rotate(c.spin * prog * 360f, Offset(x, y)) {
                    drawRect(c.color, topLeft = Offset(x - c.w / 2, y - c.w / 4), size = Size(c.w, c.w / 2), alpha = fade.coerceIn(0f, 1f))
                }
            }
        }
    }
}

// ---------- 3D hero (three.js in a transparent WebView) ----------

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun Hero3D(modifier: Modifier = Modifier, scene: String = "star") {
    AndroidView(
        modifier = modifier,
        factory = { ctx ->
            WebView(ctx).apply {
                setBackgroundColor(android.graphics.Color.TRANSPARENT)
                setLayerType(View.LAYER_TYPE_HARDWARE, null)
                settings.javaScriptEnabled = true
                settings.allowFileAccess = true
                isVerticalScrollBarEnabled = false
                isHorizontalScrollBarEnabled = false
                overScrollMode = View.OVER_SCROLL_NEVER
                loadUrl("file:///android_asset/hero.html?scene=$scene")
            }
        },
        onRelease = { it.destroy() },
    )
}

// ---------- Photos ----------

/** Row of photo thumbnails with an add button. Uses the system photo picker (no permissions needed). */
@Composable
fun PhotoPickerRow(photos: List<String>, max: Int = 4, onChange: (List<String>) -> Unit) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.PickMultipleVisualMedia(max)) { uris ->
        if (uris.isNotEmpty()) {
            scope.launch {
                val added = uris.take(max - photos.size).mapNotNull { Photos.importPhoto(ctx, it) }
                if (added.isEmpty()) Toast.makeText(ctx, "Couldn't load that photo", Toast.LENGTH_SHORT).show()
                onChange(photos + added)
            }
        }
    }
    LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        items(photos) { path ->
            Box(Modifier.size(92.dp)) {
                PhotoBox(path, Modifier.fillMaxSize())
                Box(
                    Modifier.align(Alignment.TopEnd).padding(4.dp).size(26.dp).clip(CircleShape).background(Color(0xCC000000))
                        .bouncy { onChange(photos - path); Photos.delete(path) },
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Close, contentDescription = "Remove", tint = Color.White, modifier = Modifier.size(16.dp)) }
            }
        }
        if (photos.size < max) {
            item {
                Box(
                    Modifier.size(92.dp)
                        .bouncy {
                            launcher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        }
                        .clip(RoundedCornerShape(18.dp))
                        .background(Color(0x0FFFFFFF))
                        .border(1.5.dp, Brush.linearGradient(listOf(LibBlue, LibRed)), RoundedCornerShape(18.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Filled.Add, contentDescription = null, tint = LibRed)
                        Text("Add photo", style = MaterialTheme.typography.labelSmall, color = TextMid)
                    }
                }
            }
        }
    }
}

@Composable
fun PhotoBox(path: String, modifier: Modifier = Modifier, corner: Dp = 18.dp) {
    val img = rememberPhoto(path)
    Box(modifier.clip(RoundedCornerShape(corner)).background(Ink3), contentAlignment = Alignment.Center) {
        if (img != null) Image(img, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
        else Text("🖼", fontSize = 22.sp)
    }
}

/** Launcher for picking a single photo; returns a function that opens the picker. */
@Composable
fun rememberSinglePhotoPicker(onPicked: (String) -> Unit): () -> Unit {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) {
            scope.launch {
                val path = Photos.importPhoto(ctx, uri, 800)
                if (path != null) onPicked(path) else Toast.makeText(ctx, "Couldn't load that photo", Toast.LENGTH_SHORT).show()
            }
        }
    }
    return { launcher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) }
}

// ---------- Misc ----------

@Composable
fun EmptyState(emoji: String, title: String, subtitle: String) {
    val t = rememberInfiniteTransition(label = "float")
    val y by t.animateFloat(-6f, 6f, infiniteRepeatable(tween(1600, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "y")
    Column(Modifier.fillMaxWidth().padding(vertical = 32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(emoji, fontSize = 54.sp, modifier = Modifier.graphicsLayer { translationY = y })
        Spacer(Modifier.height(12.dp))
        Text(title, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
        Spacer(Modifier.height(4.dp))
        Text(subtitle, color = TextMid, textAlign = TextAlign.Center, modifier = Modifier.padding(horizontal = 24.dp))
    }
}

@Composable
fun RatingStars(rating: Double, jobs: Int) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        if (jobs == 0) {
            Text("✨ New", color = Amber, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
        } else {
            Text("★", color = Amber, style = MaterialTheme.typography.labelLarge)
            Spacer(Modifier.width(3.dp))
            Text(String.format(java.util.Locale.US, "%.1f", rating), style = MaterialTheme.typography.labelLarge, color = TextHi)
            Text("  ·  $jobs jobs", style = MaterialTheme.typography.labelMedium, color = TextLo)
        }
    }
}

fun greeting(): String {
    val h = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)
    return when {
        h < 12 -> "Good morning"
        h < 17 -> "Good afternoon"
        else -> "Good evening"
    }
}

fun openDial(ctx: Context, phone: String) {
    try {
        ctx.startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (e: Exception) {
        Toast.makeText(ctx, "No phone app found", Toast.LENGTH_SHORT).show()
    }
}

fun openWhatsApp(ctx: Context, phone: String) {
    val digits = phone.filter { it.isDigit() }
    val intl = if (digits.startsWith("0")) "231" + digits.drop(1) else digits
    try {
        ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/$intl")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    } catch (e: Exception) {
        Toast.makeText(ctx, "WhatsApp not available", Toast.LENGTH_SHORT).show()
    }
}

// ---------- Liberia flag ----------

/** The Liberian flag drawn natively: 11 red/white stripes, blue canton, white lone star. */
@Composable
fun LiberiaFlag(modifier: Modifier = Modifier, wave: Boolean = true) {
    val t = rememberInfiniteTransition(label = "flag")
    val phase by t.animateFloat(0f, (2 * Math.PI).toFloat(), infiniteRepeatable(tween(2400, easing = LinearEasing)), label = "phase")
    Canvas(modifier.clip(RoundedCornerShape(4.dp))) {
        val w = size.width
        val h = size.height
        val stripeH = h / 11f
        val cols = 24
        val colW = w / cols
        for (c in 0 until cols) {
            val x = c * colW
            val dy = if (wave) (kotlin.math.sin(phase + c * 0.35f) * h * 0.035f) else 0f
            for (i in 0 until 11) {
                drawRect(
                    color = if (i % 2 == 0) FlagRed else Color.White,
                    topLeft = Offset(x, i * stripeH + dy),
                    size = Size(colW + 1f, stripeH + 0.5f),
                )
            }
            val cantonW = stripeH * 5
            if (x < cantonW) {
                drawRect(FlagBlue, topLeft = Offset(x, dy), size = Size(minOf(colW + 1f, cantonW - x), stripeH * 5))
            }
            // soft shading for the wave
            val shade = (kotlin.math.sin(phase + c * 0.35f) * 0.12f)
            drawRect(
                color = if (shade > 0) Color.White.copy(alpha = shade) else Color.Black.copy(alpha = -shade),
                topLeft = Offset(x, dy), size = Size(colW + 1f, h),
            )
        }
        // star in the canton
        val cs = stripeH * 5
        val cx = cs / 2
        val cy = cs / 2
        val outer = cs * 0.36f
        val inner = outer * 0.4f
        val path = androidx.compose.ui.graphics.Path()
        for (i in 0 until 10) {
            val r = if (i % 2 == 0) outer else inner
            val a = -Math.PI / 2 + i * Math.PI / 5
            val px = cx + (kotlin.math.cos(a) * r).toFloat()
            val py = cy + (kotlin.math.sin(a) * r).toFloat()
            if (i == 0) path.moveTo(px, py) else path.lineTo(px, py)
        }
        path.close()
        drawPath(path, Color.White)
    }
}

/** Thin red-and-white stripe bar, used as an accent. */
@Composable
fun FlagStripes(modifier: Modifier = Modifier, stripes: Int = 11) {
    Canvas(modifier) {
        val sw = size.width / stripes
        for (i in 0 until stripes) {
            drawRect(if (i % 2 == 0) FlagRed else Color.White, topLeft = Offset(i * sw, 0f), size = Size(sw + 0.5f, size.height))
        }
    }
}
