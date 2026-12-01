@file:OptIn(ExperimentalFoundationApi::class, ExperimentalLayoutApi::class)

package com.freedomstudio.rackit

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.absoluteValue
import kotlin.math.cos
import kotlin.math.sin

// ======================= Navigation model =======================

sealed interface Screen {
    data object Tabs : Screen
    data class ListingDetail(val listingId: String) : Screen
    data class Sell(val editId: String? = null) : Screen
    data class Posted(val listingId: String) : Screen
    data class SellerProfile(val sellerId: String) : Screen
    data class CategoryList(val categoryId: String) : Screen
    data class Chat(val convId: String) : Screen
    data object EditProfile : Screen
    data object Safety : Screen
}

class Nav(
    val push: (Screen) -> Unit,
    val pop: () -> Unit,
    val replace: (Screen) -> Unit,
    val goTab: (Int) -> Unit,
)

// ======================= Root =======================

@Composable
fun App() {
    var splashDone by remember { mutableStateOf(false) }
    val user = Repo.currentUser
    val key = when {
        !splashDone -> "splash"
        !Repo.onboarded -> "onboarding"
        user == null -> "auth"
        else -> "main:${user.id}"
    }
    Box(Modifier.fillMaxSize().background(Ink)) {
        Crossfade(targetState = key, animationSpec = tween(500), label = "root") { k ->
            when {
                k == "splash" -> SplashScreen { splashDone = true }
                k == "onboarding" -> OnboardingScreen { Repo.finishOnboarding() }
                k == "auth" -> AuthFlow()
                else -> MainFlow(k)
            }
        }
    }
}

// ======================= Splash =======================

@Composable
fun StarLogo(modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val cx = size.width / 2
        val cy = size.height / 2
        val outer = size.minDimension / 2 * 0.8f
        val inner = outer * 0.42f
        val path = Path().apply {
            for (i in 0 until 10) {
                val r = if (i % 2 == 0) outer else inner
                val a = -Math.PI / 2 + i * Math.PI / 5
                val x = cx + (cos(a) * r).toFloat()
                val y = cy + (sin(a) * r).toFloat()
                if (i == 0) moveTo(x, y) else lineTo(x, y)
            }
            close()
        }
        drawCircle(
            brush = Brush.radialGradient(listOf(LibRed.copy(alpha = 0.45f), Color.Transparent), center = Offset(cx, cy), radius = outer * 1.6f),
            radius = outer * 1.6f, center = Offset(cx, cy),
        )
        drawCircle(FlagBlue, radius = outer * 1.18f, center = Offset(cx, cy))
        drawCircle(LibRed, radius = outer * 1.18f, center = Offset(cx, cy), style = androidx.compose.ui.graphics.drawscope.Stroke(width = outer * 0.1f))
        drawPath(path, Color.White)
    }
}

@Composable
fun SplashScreen(onDone: () -> Unit) {
    val scale = remember { Animatable(0.2f) }
    val rot = remember { Animatable(-200f) }
    val textAlpha = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        launch { scale.animateTo(1f, spring(dampingRatio = 0.45f, stiffness = Spring.StiffnessLow)) }
        rot.animateTo(0f, tween(1000, easing = FastOutSlowInEasing))
        textAlpha.animateTo(1f, tween(500))
        delay(650)
        onDone()
    }
    Box(Modifier.fillMaxSize().background(Ink), contentAlignment = Alignment.Center) {
        AnimatedBackdrop()
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            StarLogo(
                Modifier.size(150.dp).graphicsLayer {
                    scaleX = scale.value
                    scaleY = scale.value
                    rotationZ = rot.value
                },
            )
            Spacer(Modifier.height(18.dp))
            Column(Modifier.graphicsLayer { alpha = textAlpha.value; translationY = (1f - textAlpha.value) * 30f }, horizontalAlignment = Alignment.CenterHorizontally) {
                BrandWordmark(MaterialTheme.typography.displayMedium)
                Spacer(Modifier.height(8.dp))
                LiberiaFlag(Modifier.width(66.dp).height(36.dp))
                Spacer(Modifier.height(10.dp))
                Text("Buy & sell anything in Liberia 🇱🇷", color = TextMid, style = MaterialTheme.typography.titleMedium)
            }
        }
    }
}

// ======================= Onboarding =======================

private data class OnboardPage(val art: String, val title: String, val body: String)

@Composable
fun OnboardingScreen(onDone: () -> Unit) {
    val pages = listOf(
        OnboardPage("star", "Sell what you\ndon't need", "Snap a photo, set your price and post in under a minute. It's free."),
        OnboardPage("🛍️", "Buy for less,\nright near you", "Phones, furniture, cars, clothes and more from people in your county."),
        OnboardPage("🤝🏾", "Chat, meet,\ndeal safely", "Chat in the app, make offers, check seller reviews and meet in busy public places."),
    )
    val pager = rememberPagerState(pageCount = { pages.size })
    val scope = rememberCoroutineScope()
    val last = pager.currentPage == pages.lastIndex
    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize().padding(24.dp)) {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                StarLogo(Modifier.size(32.dp))
                Spacer(Modifier.width(6.dp))
                Box(Modifier.weight(1f)) { BrandWordmark(MaterialTheme.typography.titleLarge) }
                Text("Skip", color = TextMid, modifier = Modifier.bouncy(onClick = onDone).padding(8.dp))
            }
            HorizontalPager(state = pager, modifier = Modifier.weight(1f)) { page ->
                val p = pages[page]
                val offset = ((pager.currentPage - page) + pager.currentPageOffsetFraction).absoluteValue.coerceIn(0f, 1f)
                Column(
                    Modifier.fillMaxSize().graphicsLayer {
                        alpha = 1f - offset * 0.7f
                        scaleX = 1f - offset * 0.15f
                        scaleY = 1f - offset * 0.15f
                    },
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center,
                ) {
                    Box(Modifier.fillMaxWidth().height(320.dp), contentAlignment = Alignment.Center) {
                        if (p.art == "star") Hero3D(Modifier.fillMaxSize()) else FloatingArt(p.art)
                    }
                    Spacer(Modifier.height(12.dp))
                    Text(p.title, style = MaterialTheme.typography.displaySmall.copy(fontSize = 34.sp, lineHeight = 40.sp), textAlign = TextAlign.Center, color = TextHi)
                    Spacer(Modifier.height(14.dp))
                    Text(p.body, color = TextMid, textAlign = TextAlign.Center, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(horizontal = 8.dp))
                }
            }
            Row(Modifier.fillMaxWidth().padding(vertical = 18.dp), horizontalArrangement = Arrangement.Center) {
                repeat(pages.size) { i ->
                    val w by animateDpAsState(if (i == pager.currentPage) 30.dp else 8.dp, spring(dampingRatio = 0.6f), label = "dot")
                    Box(
                        Modifier.padding(horizontal = 4.dp).height(8.dp).width(w).clip(RoundedCornerShape(50))
                            .background(if (i == pager.currentPage) Brush.linearGradient(listOf(LibBlue, LibRed)) else Brush.linearGradient(listOf(TextLo, TextLo))),
                    )
                }
            }
            GradientButton(if (last) "Get started" else "Next", Modifier.fillMaxWidth()) {
                if (last) onDone() else scope.launch { pager.animateScrollToPage(pager.currentPage + 1) }
            }
        }
    }
}

@Composable
fun FloatingArt(emoji: String) {
    val t = rememberInfiniteTransition(label = "art")
    val y by t.animateFloat(-14f, 14f, infiniteRepeatable(tween(1800, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "y")
    val r by t.animateFloat(-6f, 6f, infiniteRepeatable(tween(2600, easing = FastOutSlowInEasing), RepeatMode.Reverse), label = "r")
    val spin by t.animateFloat(0f, 360f, infiniteRepeatable(tween(14000, easing = androidx.compose.animation.core.LinearEasing)), label = "spin")
    Box(contentAlignment = Alignment.Center) {
        Box(
            Modifier.size(250.dp).graphicsLayer { rotationZ = spin }.clip(CircleShape)
                .background(Brush.sweepGradient(listOf(LibBlueLight, Color.White, LibRed, LibBlueLight)))
                .padding(3.dp).clip(CircleShape).background(Ink),
        )
        Box(Modifier.size(210.dp).clip(CircleShape).background(Brush.radialGradient(listOf(LibRed.copy(alpha = 0.35f), Color.Transparent))))
        Text(emoji, fontSize = 110.sp, modifier = Modifier.graphicsLayer { translationY = y; rotationZ = r })
    }
}

// ======================= Auth =======================

@Composable
fun AuthFlow() {
    var screen by rememberSaveable { mutableStateOf("welcome") }
    BackHandler(enabled = screen != "welcome") { screen = "welcome" }
    AnimatedContent(
        targetState = screen,
        transitionSpec = {
            if (targetState == "welcome") {
                (slideInHorizontally(tween(350)) { -it / 3 } + fadeIn(tween(350))) togetherWith (slideOutHorizontally(tween(350)) { it / 3 } + fadeOut(tween(250)))
            } else {
                (slideInHorizontally(tween(350)) { it / 3 } + fadeIn(tween(350))) togetherWith (slideOutHorizontally(tween(350)) { -it / 3 } + fadeOut(tween(250)))
            }
        },
        label = "auth",
    ) { s ->
        when (s) {
            "welcome" -> WelcomeScreen(onSignUp = { screen = "signup" }, onLogin = { screen = "login" })
            "login" -> LoginScreen(onBack = { screen = "welcome" })
            else -> SignUpScreen(onBack = { screen = "welcome" }, onLogin = { screen = "login" })
        }
    }
}

@Composable
fun WelcomeScreen(onSignUp: () -> Unit, onLogin: () -> Unit) {
    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(24.dp)) {
            Box(Modifier.fillMaxWidth().height(300.dp)) { Hero3D(Modifier.fillMaxSize()) }
            StaggerIn(0) {
                Column {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        BrandWordmark(MaterialTheme.typography.displayMedium)
                        Spacer(Modifier.width(12.dp))
                        LiberiaFlag(Modifier.width(54.dp).height(30.dp))
                    }
                    Text("Liberia's marketplace for pre-loved stuff. Sell fast, buy smart.", color = TextMid, style = MaterialTheme.typography.bodyLarge)
                }
            }
            Spacer(Modifier.height(20.dp))
            StaggerIn(1) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    listOf("🆓" to "Free to post", "💬" to "In-app chat", "🛡️" to "Safety first").forEach { (e, t) ->
                        Column(
                            Modifier.weight(1f).clip(RoundedCornerShape(18.dp)).background(Color(0x14FFFFFF)).padding(vertical = 12.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text(e, fontSize = 22.sp)
                            Text(t, style = MaterialTheme.typography.labelMedium, color = TextHi)
                        }
                    }
                }
            }
            Spacer(Modifier.height(24.dp))
            StaggerIn(2) { GradientButton("Create free account", Modifier.fillMaxWidth(), onClick = onSignUp) }
            Spacer(Modifier.height(12.dp))
            StaggerIn(3) { GhostButton("I already have an account", Modifier.fillMaxWidth(), height = 56.dp, onClick = onLogin) }
        }
    }
}

@Composable
fun LoginScreen(onBack: () -> Unit) {
    var phone by rememberSaveable { mutableStateOf("") }
    var pin by rememberSaveable { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize().imePadding().verticalScroll(rememberScrollState())) {
            TopBar("", onBack)
            Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                StarLogo(Modifier.size(72.dp))
                Text("Welcome back 👋🏾", style = MaterialTheme.typography.headlineLarge)
                Text("Log in with your phone number and PIN.", color = TextMid)
                Spacer(Modifier.height(6.dp))
                HustleField(phone, { v -> phone = v.filter { c -> c.isDigit() || c == '+' }.take(15); error = null }, "Phone number", placeholder = "0770 123 456", keyboard = KeyboardType.Phone)
                HustleField(pin, { v -> pin = v.filter { c -> c.isDigit() }.take(4); error = null }, "4-digit PIN", keyboard = KeyboardType.NumberPassword, password = true)
                ErrorText(error)
                GradientButton("Log in", Modifier.fillMaxWidth(), enabled = phone.length >= 7 && pin.length == 4) {
                    error = Repo.login(phone, pin)
                }
                Text(
                    "Your account is saved on this phone. Forgot your PIN? Sign up again with a different number, or reset the app data.",
                    color = TextLo, style = MaterialTheme.typography.bodySmall,
                )
            }
        }
    }
}

@Composable
fun ErrorText(error: String?) {
    if (error != null) {
        Text(
            "⚠️  $error",
            color = Rose,
            style = MaterialTheme.typography.bodyMedium,
            modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(Rose.copy(alpha = 0.12f)).padding(12.dp),
        )
    }
}

@Composable
fun SignUpScreen(onBack: () -> Unit, onLogin: () -> Unit) {
    var name by rememberSaveable { mutableStateOf("") }
    var phone by rememberSaveable { mutableStateOf("") }
    var pin by rememberSaveable { mutableStateOf("") }
    var pin2 by rememberSaveable { mutableStateOf("") }
    var county by rememberSaveable { mutableStateOf("Montserrado") }
    var area by rememberSaveable { mutableStateOf("") }
    var photo by rememberSaveable { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    val pickPhoto = rememberSinglePhotoPicker { photo = it }

    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize().imePadding().verticalScroll(rememberScrollState())) {
            TopBar("Create account", onBack)
            Column(Modifier.padding(horizontal = 24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(Modifier.bouncy(onClick = pickPhoto)) {
                        Avatar(name.ifBlank { "+" }, 84.dp, photo, ring = true)
                        Box(
                            Modifier.align(Alignment.BottomEnd).size(28.dp).clip(CircleShape).background(LibRed),
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Filled.Add, contentDescription = "Add photo", tint = Color.White, modifier = Modifier.size(18.dp)) }
                    }
                    Spacer(Modifier.width(16.dp))
                    Column {
                        Text("Profile photo", style = MaterialTheme.typography.titleMedium)
                        Text("Buyers trust sellers with a photo", color = TextMid, style = MaterialTheme.typography.bodySmall)
                    }
                }
                HustleField(name, { name = it.take(40); error = null }, "Full name", placeholder = "e.g. Musu Kollie")
                HustleField(phone, { v -> phone = v.filter { c -> c.isDigit() || c == '+' }.take(15); error = null }, "Phone / WhatsApp", placeholder = "0770 123 456", keyboard = KeyboardType.Phone)
                HustleField(pin, { v -> pin = v.filter { c -> c.isDigit() }.take(4); error = null }, "Create a 4-digit PIN", keyboard = KeyboardType.NumberPassword, password = true)
                HustleField(pin2, { v -> pin2 = v.filter { c -> c.isDigit() }.take(4); error = null }, "Confirm PIN", keyboard = KeyboardType.NumberPassword, password = true)
                FieldLabel("Your county")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Seed.counties.forEach { c -> HChip(c, county == c) { county = c } }
                }
                HustleField(area, { area = it.take(40) }, "Town / community", placeholder = "e.g. Sinkor, Paynesville, Kakata")
                ErrorText(error)
                GradientButton("Create account", Modifier.fillMaxWidth()) {
                    error = when {
                        name.isBlank() -> "Please enter your name"
                        phone.filter { it.isDigit() }.length < 7 -> "Please enter a valid phone number"
                        pin.length != 4 -> "PIN must be 4 digits"
                        pin != pin2 -> "The two PINs don't match"
                        else -> Repo.signUp(name, phone, pin, county, area, photo)
                    }
                }
                Text("By signing up you agree to trade honestly and meet buyers safely.", color = TextLo, style = MaterialTheme.typography.bodySmall)
                Row(Modifier.fillMaxWidth().padding(bottom = 24.dp), horizontalArrangement = Arrangement.Center) {
                    Text("Have an account? ", color = TextMid)
                    Text("Log in", color = LibRedLight, fontWeight = FontWeight.Bold, modifier = Modifier.bouncy(onClick = onLogin))
                }
            }
        }
    }
}

// ======================= Main (signed in) =======================

@Composable
fun MainFlow(key: String) {
    val stack = remember(key) { mutableStateListOf<Screen>(Screen.Tabs) }
    var tab by rememberSaveable(key) { mutableIntStateOf(0) }
    var forward by remember { mutableStateOf(true) }
    val nav = remember(key) {
        Nav(
            push = { s ->
                forward = true
                stack.add(s)
            },
            pop = {
                forward = false
                if (stack.size > 1) stack.removeAt(stack.lastIndex)
            },
            replace = { s ->
                forward = true
                if (stack.size > 1) stack.removeAt(stack.lastIndex)
                stack.add(s)
            },
            goTab = { t ->
                forward = false
                while (stack.size > 1) stack.removeAt(stack.lastIndex)
                tab = t
            },
        )
    }

    BackHandler(enabled = stack.size > 1 || tab != 0) {
        if (stack.size > 1) nav.pop() else tab = 0
    }

    AnimatedContent(
        targetState = stack.last(),
        transitionSpec = {
            if (forward) {
                (slideInHorizontally(tween(340)) { it / 2 } + fadeIn(tween(340))) togetherWith
                    (slideOutHorizontally(tween(340)) { -it / 5 } + fadeOut(tween(240)))
            } else {
                (slideInHorizontally(tween(340)) { -it / 5 } + fadeIn(tween(340))) togetherWith
                    (slideOutHorizontally(tween(340)) { it / 2 } + fadeOut(tween(240)))
            }
        },
        label = "nav",
        modifier = Modifier.fillMaxSize().background(Ink),
    ) { screen ->
        Box(Modifier.fillMaxSize().background(Ink)) {
            when (screen) {
                Screen.Tabs -> TabsHost(tab, { tab = it }, nav)
                is Screen.ListingDetail -> ListingDetailScreen(screen.listingId, nav)
                is Screen.Sell -> SellScreen(screen.editId, nav)
                is Screen.Posted -> PostedScreen(screen.listingId, nav)
                is Screen.SellerProfile -> SellerProfileScreen(screen.sellerId, nav)
                is Screen.CategoryList -> CategoryScreen(screen.categoryId, nav)
                is Screen.Chat -> ChatScreen(screen.convId, nav)
                Screen.EditProfile -> EditProfileScreen(nav)
                Screen.Safety -> SafetyScreen(nav)
            }
        }
    }
}

private data class NavEntry(val label: String, val icon: ImageVector, val badge: Int = 0)

@Composable
fun TabsHost(tab: Int, onTab: (Int) -> Unit, nav: Nav) {
    val unread = Repo.totalUnread()
    val entries = listOf(
        NavEntry("Home", Icons.Filled.Home),
        NavEntry("Search", Icons.Filled.Search),
        NavEntry("Chats", Icons.Filled.Email, unread),
        NavEntry("Profile", Icons.Filled.Person),
    )
    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Crossfade(targetState = tab, animationSpec = tween(280), label = "tabs") { t ->
            when (t) {
                0 -> HomeTab(nav, onTab)
                1 -> SearchTab(nav)
                2 -> MessagesTab(nav)
                else -> ProfileTab(nav)
            }
        }
        FloatingNavBar(
            entries = entries,
            selected = tab,
            onSelect = onTab,
            onCenter = { nav.push(Screen.Sell()) },
            modifier = Modifier.align(Alignment.BottomCenter),
        )
    }
}

@Composable
private fun FloatingNavBar(entries: List<NavEntry>, selected: Int, onSelect: (Int) -> Unit, onCenter: (() -> Unit)?, modifier: Modifier) {
    val shape = RoundedCornerShape(28.dp)
    Box(modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 14.dp)) {
        Row(
            Modifier.fillMaxWidth().height(72.dp).clip(shape).background(Color(0xF20A1534)).border(1.dp, Stroke, shape).padding(horizontal = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceAround,
        ) {
            entries.forEachIndexed { i, e ->
                if (onCenter != null && i == entries.size / 2) CenterAction(onCenter)
                NavItem(e, selected == i) { onSelect(i) }
            }
        }
    }
}

@Composable
private fun NavItem(e: NavEntry, selected: Boolean, onClick: () -> Unit) {
    val scale by animateFloatAsState(if (selected) 1.12f else 1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy), label = "ns")
    val tint by animateColorAsState(if (selected) Color.White else TextLo, label = "nt")
    val bg by animateFloatAsState(if (selected) 1f else 0f, tween(250), label = "nb")
    Column(Modifier.bouncy(onClick = onClick).padding(horizontal = 4.dp, vertical = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(
            Modifier.size(width = 50.dp, height = 32.dp).clip(RoundedCornerShape(12.dp))
                .background(Brush.linearGradient(listOf(LibBlue.copy(alpha = 0.9f * bg), LibRed.copy(alpha = 0.9f * bg)))),
            contentAlignment = Alignment.Center,
        ) {
            Icon(e.icon, contentDescription = e.label, tint = tint, modifier = Modifier.size(21.dp).scale(scale))
            if (e.badge > 0) {
                Box(
                    Modifier.align(Alignment.TopEnd).padding(top = 1.dp, end = 6.dp).size(17.dp).clip(CircleShape).background(LibRed),
                    contentAlignment = Alignment.Center,
                ) { Text(if (e.badge > 9) "9+" else "${e.badge}", color = Color.White, fontSize = 9.sp, fontWeight = FontWeight.Bold) }
            }
        }
        Spacer(Modifier.height(3.dp))
        Text(e.label, style = MaterialTheme.typography.labelSmall, color = tint, maxLines = 1)
    }
}

@Composable
private fun CenterAction(onClick: () -> Unit) {
    val t = rememberInfiniteTransition(label = "center")
    val pulse by t.animateFloat(1f, 1.25f, infiniteRepeatable(tween(1200), RepeatMode.Reverse), label = "pulse")
    Box(Modifier.size(62.dp), contentAlignment = Alignment.Center) {
        Box(Modifier.size(54.dp).scale(pulse).clip(CircleShape).background(LibRed.copy(alpha = 0.25f)))
        Box(
            Modifier.size(54.dp).bouncy(onClick = onClick).clip(CircleShape).background(Brush.linearGradient(listOf(LibBlue, LibRed, LibBlue))),
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.Filled.Add, contentDescription = "Sell an item", tint = Color.White, modifier = Modifier.size(28.dp)) }
    }
}

/** Screen scaffold with the animated backdrop and a top bar. */
@Composable
fun SubScreen(title: String, nav: Nav, bottomBar: (@Composable () -> Unit)? = null, content: @Composable () -> Unit) {
    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize()) {
            TopBar(title, nav.pop)
            Box(Modifier.weight(1f)) { content() }
            if (bottomBar != null) {
                Box(
                    Modifier.fillMaxWidth().background(Brush.verticalGradient(listOf(Color.Transparent, Ink, Ink))).imePadding()
                        .padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 16.dp),
                ) { bottomBar() }
            }
        }
    }
}

@Composable
fun NotFound(nav: Nav) {
    SubScreen("Not found", nav) {
        EmptyState("🔎", "Not available", "This item was removed or no longer exists.")
    }
}

@Composable
fun AppearScale(content: @Composable () -> Unit) {
    var shown by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { shown = true }
    androidx.compose.animation.AnimatedVisibility(
        visible = shown,
        enter = scaleIn(spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessLow)) + fadeIn(),
    ) { content() }
}
