@file:OptIn(ExperimentalLayoutApi::class, ExperimentalFoundationApi::class)

package com.freedomstudio.rackit

import android.content.Intent
import android.widget.Toast
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

private val textShadow = Shadow(Color(0x99000000), Offset(0f, 2f), 6f)

// ======================= Listing visuals =======================

/** First photo of a listing, or colourful emoji art for sample listings. */
@Composable
fun ListingImage(l: Listing, modifier: Modifier = Modifier, corner: Dp = 20.dp, index: Int = 0) {
    if (l.photos.isNotEmpty()) {
        PhotoBox(l.photos[index.coerceIn(0, l.photos.lastIndex)], modifier, corner)
    } else {
        EmojiArt(l.emoji ?: Repo.category(l.categoryId).emoji, Color(Repo.category(l.categoryId).color), modifier, corner)
    }
}

@Composable
fun EmojiArt(emoji: String, color: Color, modifier: Modifier = Modifier, corner: Dp = 20.dp) {
    Box(
        modifier.clip(RoundedCornerShape(corner))
            .background(Brush.linearGradient(listOf(lerp(color, Color.White, 0.15f), lerp(color, Ink, 0.55f)))),
        contentAlignment = Alignment.Center,
    ) {
        Box(Modifier.fillMaxSize().background(Brush.radialGradient(listOf(Color.White.copy(alpha = 0.25f), Color.Transparent))))
        Text(emoji, fontSize = 64.sp)
    }
}

@Composable
fun HeartButton(listingId: String, size: Dp = 36.dp) {
    val fav = Repo.isFavorite(listingId)
    val pop = remember { Animatable(1f) }
    val scope = rememberCoroutineScope()
    Box(
        Modifier.size(size).bouncy {
            Repo.toggleFavorite(listingId)
            scope.launch {
                pop.snapTo(0.6f)
                pop.animateTo(1f, spring(dampingRatio = Spring.DampingRatioHighBouncy, stiffness = Spring.StiffnessMedium))
            }
        }.clip(CircleShape).background(Color(0x99000000)),
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            if (fav) Icons.Filled.Favorite else Icons.Filled.FavoriteBorder,
            contentDescription = if (fav) "Remove from saved" else "Save",
            tint = if (fav) LibRed else Color.White,
            modifier = Modifier.size(size * 0.55f).graphicsLayer { scaleX = pop.value; scaleY = pop.value },
        )
    }
}

@Composable
fun ListingCard(l: Listing, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Column(
        modifier.bouncy(onClick = onClick).clip(RoundedCornerShape(22.dp))
            .background(Brush.verticalGradient(listOf(Color(0xFF0F1E48), Color(0xFF0A1636))))
            .border(1.dp, Stroke, RoundedCornerShape(22.dp)),
    ) {
        Box(Modifier.fillMaxWidth().aspectRatio(1f)) {
            ListingImage(l, Modifier.fillMaxSize(), corner = 0.dp)
            Text(
                l.condition,
                color = Color.White,
                style = MaterialTheme.typography.labelSmall,
                modifier = Modifier.align(Alignment.TopStart).padding(8.dp).clip(RoundedCornerShape(50))
                    .background(Color(0xB3000000)).padding(horizontal = 8.dp, vertical = 3.dp),
            )
            if (l.sellerId != Repo.myId) Box(Modifier.align(Alignment.TopEnd).padding(6.dp)) { HeartButton(l.id, 32.dp) }
            if (l.photos.size > 1) {
                Text(
                    "📷 ${l.photos.size}", color = Color.White, style = MaterialTheme.typography.labelSmall,
                    modifier = Modifier.align(Alignment.BottomEnd).padding(8.dp).clip(RoundedCornerShape(50)).background(Color(0xB3000000)).padding(horizontal = 7.dp, vertical = 2.dp),
                )
            }
            if (l.status == "Sold") {
                Box(Modifier.fillMaxSize().background(Color(0x99000000)), contentAlignment = Alignment.Center) {
                    Text("SOLD", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 22.sp,
                        modifier = Modifier.graphicsLayer { rotationZ = -12f }.clip(RoundedCornerShape(8.dp)).background(LibRed).padding(horizontal = 14.dp, vertical = 4.dp))
                }
            }
        }
        Column(Modifier.padding(horizontal = 12.dp, vertical = 10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(Repo.money(l.price), style = MaterialTheme.typography.titleMedium, color = Mint, maxLines = 1, modifier = Modifier.weight(1f, fill = false))
                if (l.negotiable) Text("  Neg.", color = TextLo, style = MaterialTheme.typography.labelSmall)
            }
            Text(l.title, style = MaterialTheme.typography.bodyMedium, color = TextHi, maxLines = 2, overflow = TextOverflow.Ellipsis, modifier = Modifier.height(42.dp))
            Spacer(Modifier.height(4.dp))
            Text("📍 ${l.area} · ${Repo.timeAgo(maxOf(l.createdAt, l.boostedAt))}", color = TextLo, style = MaterialTheme.typography.labelSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (l.delivery) Text("🚚 Delivery available", color = Sky, style = MaterialTheme.typography.labelSmall)
        }
    }
}

/** Two-column grid rows inside a LazyColumn. */
fun LazyListScope.listingGrid(list: List<Listing>, nav: Nav, keyPrefix: String, horizontalPadding: Dp = 20.dp) {
    val rows = list.chunked(2)
    items(rows.size, key = { "$keyPrefix${rows[it].first().id}" }) { r ->
        Row(Modifier.padding(horizontal = horizontalPadding), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            rows[r].forEachIndexed { i, l ->
                Box(Modifier.weight(1f)) {
                    StaggerIn(r * 2 + i) { ListingCard(l, Modifier.fillMaxWidth()) { nav.push(Screen.ListingDetail(l.id)) } }
                }
            }
            if (rows[r].size == 1) Spacer(Modifier.weight(1f))
        }
    }
}

@Composable
fun ListingCarousel(list: List<Listing>, nav: Nav) {
    LazyRow(horizontalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(horizontal = 20.dp)) {
        items(list.size) { i ->
            StaggerIn(i) { ListingCard(list[i], Modifier.width(170.dp)) { nav.push(Screen.ListingDetail(list[i].id)) } }
        }
    }
}

// ======================= Home =======================

@Composable
fun HomeTab(nav: Nav, onTab: (Int) -> Unit) {
    val user = Repo.currentUser
    val fresh = Repo.freshToday()
    val near = Repo.nearMe()
    val deals = Repo.deals()
    val all = Repo.activeListings().filter { it.sellerId != Repo.myId }
    LazyColumn(
        Modifier.fillMaxSize().statusBarsPadding(),
        contentPadding = PaddingValues(top = 12.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        item {
            Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        LiberiaFlag(Modifier.width(26.dp).height(15.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("${greeting()},", color = TextMid)
                    }
                    Text("${user?.name?.substringBefore(' ').orEmpty()} 👋🏾", style = MaterialTheme.typography.headlineMedium)
                    Text("📍 ${user?.area ?: ""}, ${user?.county ?: ""}", color = TextLo, style = MaterialTheme.typography.labelMedium)
                }
                CurrencyToggle()
                Spacer(Modifier.width(10.dp))
                Box(Modifier.bouncy { onTab(3) }) { Avatar(user?.name ?: "?", 46.dp, user?.photo) }
            }
        }
        item { Box(Modifier.padding(horizontal = 20.dp)) { HomeHero(nav) } }
        item {
            Row(
                Modifier.padding(horizontal = 20.dp).fillMaxWidth().height(54.dp).bouncy { onTab(1) }.clip(RoundedCornerShape(18.dp))
                    .background(Color(0x14FFFFFF)).border(1.dp, Stroke, RoundedCornerShape(18.dp)).padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Filled.Search, contentDescription = null, tint = TextMid)
                Spacer(Modifier.width(10.dp))
                Text("Search phones, sofas, cars…", color = TextLo, style = MaterialTheme.typography.bodyMedium)
            }
        }
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(14.dp), contentPadding = PaddingValues(horizontal = 20.dp)) {
                items(Seed.categories.size) { i ->
                    val c = Seed.categories[i]
                    StaggerIn(i) {
                        Column(Modifier.width(72.dp).bouncy { nav.push(Screen.CategoryList(c.id)) }, horizontalAlignment = Alignment.CenterHorizontally) {
                            Box(
                                Modifier.size(62.dp).clip(RoundedCornerShape(22.dp))
                                    .background(Brush.linearGradient(listOf(Color(c.color), lerp(Color(c.color), Ink, 0.5f)))),
                                contentAlignment = Alignment.Center,
                            ) { Text(c.emoji, fontSize = 28.sp) }
                            Spacer(Modifier.height(6.dp))
                            Text(c.name, style = MaterialTheme.typography.labelSmall, color = TextHi, maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center)
                        }
                    }
                }
            }
        }
        if (fresh.isNotEmpty()) {
            item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("🔥 Fresh today", "See all") { onTab(1) } } }
            item { ListingCarousel(fresh, nav) }
        }
        if (near.isNotEmpty()) {
            item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("📍 Near you in ${user?.county ?: "Liberia"}") } }
            listingGrid(near.take(4), nav, "near")
        }
        if (deals.isNotEmpty()) {
            item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("💸 Deals under ${Repo.money(50)}") } }
            item { ListingCarousel(deals, nav) }
        }
        item {
            Box(Modifier.padding(horizontal = 20.dp)) {
                GlassCard(Modifier.fillMaxWidth(), onClick = { nav.push(Screen.Safety) }, highlight = true) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("🛡️", fontSize = 30.sp)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Trade safely", style = MaterialTheme.typography.titleMedium)
                            Text("Meet in busy public places, check the item before you pay, never send money first.", color = TextMid, style = MaterialTheme.typography.bodySmall)
                        }
                        Text("›", color = TextMid, fontSize = 24.sp)
                    }
                }
            }
        }
        item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("🛍️ Everything for sale (${all.size})") } }
        listingGrid(all, nav, "all")
    }
}

@Composable
private fun HomeHero(nav: Nav) {
    val shape = RoundedCornerShape(30.dp)
    Box(
        Modifier.fillMaxWidth().height(220.dp).clip(shape)
            .background(Brush.linearGradient(listOf(FlagBlue, Color(0xFF0B1E5C), Color(0xFF6A0A1F))))
            .border(1.dp, Brush.linearGradient(listOf(LibBlue, LibRed, LibBlue)), shape),
    ) {
        Box(Modifier.fillMaxSize().padding(start = 110.dp)) { Hero3D(Modifier.fillMaxSize()) }
        Box(Modifier.fillMaxSize().background(Brush.horizontalGradient(0f to Color(0xE6001A4A), 0.55f to Color(0x80001A4A), 1f to Color.Transparent)))
        FlagStripes(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(5.dp))
        Column(Modifier.fillMaxSize().padding(20.dp), verticalArrangement = Arrangement.SpaceBetween) {
            Column {
                Text("Got stuff you\nno longer use?", style = MaterialTheme.typography.headlineSmall.copy(fontSize = 25.sp, lineHeight = 30.sp, shadow = textShadow), color = Color.White)
                Spacer(Modifier.height(6.dp))
                Text("Turn it into cash today.", color = Color.White.copy(alpha = 0.9f), style = MaterialTheme.typography.bodyMedium)
            }
            Box(
                Modifier.bouncy { nav.push(Screen.Sell()) }.clip(RoundedCornerShape(16.dp)).background(LibRed).padding(horizontal = 18.dp, vertical = 12.dp),
            ) { Text("📸  Sell now", color = Color.White, fontWeight = FontWeight.ExtraBold) }
        }
    }
}

// ======================= Search =======================

@Composable
fun SearchTab(nav: Nav) {
    var query by rememberSaveable { mutableStateOf("") }
    var cat by rememberSaveable { mutableStateOf("all") }
    var county by rememberSaveable { mutableStateOf("All counties") }
    var cond by rememberSaveable { mutableStateOf("Any condition") }
    var sort by rememberSaveable { mutableStateOf("Newest") }
    var min by rememberSaveable { mutableStateOf("") }
    var max by rememberSaveable { mutableStateOf("") }
    var showFilters by rememberSaveable { mutableStateOf(false) }

    val results = Repo.search(
        query,
        if (cat == "all") null else cat,
        if (county == "All counties") null else county,
        if (cond == "Any condition") null else cond,
        min.toIntOrNull()?.let { Repo.toUsd(it) },
        max.toIntOrNull()?.let { Repo.toUsd(it) },
        sort,
    )
    val activeFilters = listOf(cat != "all", county != "All counties", cond != "Any condition", min.isNotBlank(), max.isNotBlank()).count { it }

    LazyColumn(
        Modifier.fillMaxSize().statusBarsPadding(),
        contentPadding = PaddingValues(top = 16.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item { Text("Search", style = MaterialTheme.typography.headlineMedium, modifier = Modifier.padding(horizontal = 20.dp)) }
        item {
            Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
                Box(Modifier.weight(1f)) {
                    HustleField(
                        query, { query = it.take(60) }, "What are you looking for?",
                        leading = { Icon(Icons.Filled.Search, contentDescription = null, tint = TextMid) },
                    )
                }
                Spacer(Modifier.width(10.dp))
                Box(
                    Modifier.size(56.dp).bouncy { showFilters = !showFilters }.clip(RoundedCornerShape(16.dp))
                        .background(if (showFilters || activeFilters > 0) Brush.linearGradient(listOf(LibBlue, LibRed)) else Brush.linearGradient(listOf(Color(0x14FFFFFF), Color(0x14FFFFFF)))),
                    contentAlignment = Alignment.Center,
                ) { Text(if (activeFilters > 0) "⚙️$activeFilters" else "⚙️", fontSize = 18.sp) }
            }
        }
        if (query.isBlank() && Repo.recentSearches.isNotEmpty()) {
            item {
                Column(Modifier.padding(horizontal = 20.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text("Recent searches", color = TextMid, style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f))
                        Text("Clear", color = LibRedLight, style = MaterialTheme.typography.labelLarge, modifier = Modifier.bouncy { Repo.clearSearches() })
                    }
                    Spacer(Modifier.height(8.dp))
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Repo.recentSearches.forEach { r -> HChip("🕘 $r", false) { query = r } }
                    }
                }
            }
        }
        item {
            AnimatedVisibility(visible = showFilters, enter = expandVertically() + fadeIn(), exit = shrinkVertically() + fadeOut()) {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    val labels = listOf("All") + Seed.categories.map { "${it.emoji} ${it.name}" }
                    val ids = listOf("all") + Seed.categories.map { it.id }
                    FilterLabel("Category")
                    ChipRow(labels, labels[ids.indexOf(cat).coerceAtLeast(0)], PaddingValues(horizontal = 20.dp)) { label -> cat = ids[labels.indexOf(label)] }
                    FilterLabel("County")
                    ChipRow(listOf("All counties") + Seed.counties, county, PaddingValues(horizontal = 20.dp)) { county = it }
                    FilterLabel("Condition")
                    ChipRow(listOf("Any condition") + Seed.conditions, cond, PaddingValues(horizontal = 20.dp)) { cond = it }
                    FilterLabel("Price (${Repo.moneySymbol()})")
                    Row(Modifier.padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Box(Modifier.weight(1f)) { HustleField(min, { v -> min = v.filter { c -> c.isDigit() }.take(8) }, "Min", keyboard = KeyboardType.Number) }
                        Box(Modifier.weight(1f)) { HustleField(max, { v -> max = v.filter { c -> c.isDigit() }.take(8) }, "Max", keyboard = KeyboardType.Number) }
                    }
                    if (activeFilters > 0) {
                        Text(
                            "Reset filters", color = LibRedLight, style = MaterialTheme.typography.labelLarge,
                            modifier = Modifier.padding(horizontal = 20.dp).bouncy {
                                cat = "all"; county = "All counties"; cond = "Any condition"; min = ""; max = ""
                            },
                        )
                    }
                }
            }
        }
        item { ChipRow(listOf("Newest", "Lowest price", "Highest price", "Most viewed"), sort, PaddingValues(horizontal = 20.dp)) { sort = it } }
        item {
            Text(
                "${results.size} item${if (results.size == 1) "" else "s"} found",
                color = TextMid, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(horizontal = 20.dp),
            )
        }
        if (results.isEmpty()) item { EmptyState("🔍", "Nothing found", "Try another word or remove some filters.") }
        listingGrid(results, nav, "search")
    }
    LaunchedEffect(query) {
        kotlinx.coroutines.delay(1500)
        if (query.isNotBlank()) Repo.rememberSearch(query)
    }
}

@Composable
private fun FilterLabel(text: String) {
    Text(text, color = TextMid, style = MaterialTheme.typography.labelLarge, modifier = Modifier.padding(horizontal = 20.dp))
}

@Composable
fun CategoryScreen(categoryId: String, nav: Nav) {
    val c = Repo.category(categoryId)
    var sort by rememberSaveable { mutableStateOf("Newest") }
    val list = Repo.search("", categoryId, null, null, null, null, sort)
    SubScreen("${c.emoji} ${c.name}", nav) {
        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(bottom = 40.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item { ChipRow(listOf("Newest", "Lowest price", "Highest price", "Most viewed"), sort, PaddingValues(horizontal = 20.dp)) { sort = it } }
            item { Text("${list.size} item(s)", color = TextMid, modifier = Modifier.padding(horizontal = 20.dp)) }
            if (list.isEmpty()) {
                item { EmptyState(c.emoji, "Nothing here yet", "Be the first to sell something in ${c.name}.") }
                item { Box(Modifier.padding(horizontal = 20.dp)) { GradientButton("Sell in ${c.name}", Modifier.fillMaxWidth()) { nav.push(Screen.Sell()) } } }
            }
            listingGrid(list, nav, "cat")
        }
    }
}

// ======================= Listing detail =======================

@Composable
fun ListingDetailScreen(listingId: String, nav: Nav) {
    val l = Repo.listing(listingId)
    if (l == null) {
        NotFound(nav)
        return
    }
    val ctx = LocalContext.current
    val cat = Repo.category(l.categoryId)
    val mine = l.sellerId == Repo.myId
    val seller = Repo.seller(l.sellerId)
    val (rating, reviewCount) = Repo.sellerRating(l.sellerId)
    val pages = if (l.photos.isEmpty()) 1 else l.photos.size
    val pager = rememberPagerState(pageCount = { pages })
    var offerOpen by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var fullPhoto by remember { mutableStateOf<Int?>(null) }

    LaunchedEffect(listingId) { Repo.addView(listingId) }

    fun share() {
        val text = "Check out \"${l.title}\" for ${Repo.money(l.price)} on RackIt 🇱🇷 (${l.area}, ${l.county})"
        val i = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, text)
        }
        try {
            ctx.startActivity(Intent.createChooser(i, "Share listing").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (_: Exception) {
        }
    }

    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize()) {
            LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(bottom = 24.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                item {
                    Box(Modifier.fillMaxWidth().height(390.dp)) {
                        HorizontalPager(state = pager, modifier = Modifier.fillMaxSize()) { page ->
                            ListingImage(l, Modifier.fillMaxSize().bouncy { if (l.photos.isNotEmpty()) fullPhoto = page }, corner = 0.dp, index = page)
                        }
                        Box(Modifier.fillMaxWidth().height(110.dp).background(Brush.verticalGradient(listOf(Color(0x99000000), Color.Transparent))))
                        Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(90.dp).background(Brush.verticalGradient(listOf(Color.Transparent, Ink))))
                        Row(Modifier.fillMaxWidth().statusBarsPadding().padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            CircleIconButton(Icons.AutoMirrored.Filled.ArrowBack, "Back", nav.pop)
                            Spacer(Modifier.weight(1f))
                            CircleIconButton(Icons.Filled.Share, "Share") { share() }
                            if (!mine) {
                                Spacer(Modifier.width(10.dp))
                                HeartButton(l.id, 44.dp)
                            }
                        }
                        if (pages > 1) {
                            Row(Modifier.align(Alignment.BottomCenter).padding(bottom = 14.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                repeat(pages) { i ->
                                    Box(
                                        Modifier.size(width = if (i == pager.currentPage) 22.dp else 7.dp, height = 7.dp).clip(RoundedCornerShape(50))
                                            .background(if (i == pager.currentPage) Color.White else Color(0x80FFFFFF)),
                                    )
                                }
                            }
                        }
                        if (l.status == "Sold") {
                            Text(
                                "SOLD", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 18.sp,
                                modifier = Modifier.align(Alignment.BottomStart).padding(16.dp).clip(RoundedCornerShape(8.dp)).background(LibRed).padding(horizontal = 12.dp, vertical = 4.dp),
                            )
                        }
                    }
                }
                item {
                    Column(Modifier.padding(horizontal = 20.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            AnimatedMoney(l.price, MaterialTheme.typography.headlineLarge, Mint)
                            Spacer(Modifier.width(10.dp))
                            if (l.negotiable) StatusPill("Negotiable", Sky)
                        }
                        if (Repo.currency == "LRD") Text("≈ US$${l.price}", color = TextLo, style = MaterialTheme.typography.labelMedium)
                        Spacer(Modifier.height(6.dp))
                        Text(l.title, style = MaterialTheme.typography.headlineSmall)
                        Spacer(Modifier.height(8.dp))
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Tag("✨ ${l.condition}")
                            Tag("${cat.emoji} ${cat.name}")
                            if (l.delivery) Tag("🚚 Delivery")
                        }
                        Spacer(Modifier.height(10.dp))
                        Text(
                            "📍 ${l.area}, ${l.county}   ·   🕘 ${Repo.timeAgo(l.createdAt)}   ·   👁 ${l.views}   ·   ❤️ ${Repo.favoriteCount(l.id)}",
                            color = TextLo, style = MaterialTheme.typography.labelMedium,
                        )
                    }
                }
                item {
                    Box(Modifier.padding(horizontal = 20.dp)) {
                        GlassCard(Modifier.fillMaxWidth()) {
                            Text("Description", style = MaterialTheme.typography.titleMedium)
                            Spacer(Modifier.height(6.dp))
                            Text(l.description, color = TextMid)
                        }
                    }
                }
                if (seller != null) {
                    item {
                        Box(Modifier.padding(horizontal = 20.dp)) {
                            GlassCard(Modifier.fillMaxWidth(), onClick = { nav.push(Screen.SellerProfile(seller.id)) }) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Avatar(seller.name, 54.dp, seller.photo, ring = true)
                                    Spacer(Modifier.width(12.dp))
                                    Column(Modifier.weight(1f)) {
                                        Row(verticalAlignment = Alignment.CenterVertically) {
                                            Text(if (mine) "You" else seller.name, style = MaterialTheme.typography.titleMedium)
                                            if (seller.verified) Text("  ✔ Verified", color = Sky, style = MaterialTheme.typography.labelMedium)
                                        }
                                        RatingStars(rating, reviewCount)
                                        Text("Member since ${seller.memberSince} · replies ${seller.replies}", color = TextLo, style = MaterialTheme.typography.labelSmall)
                                    }
                                    Text("›", color = TextMid, fontSize = 24.sp)
                                }
                            }
                        }
                    }
                }
                if (!mine) {
                    item {
                        Box(Modifier.padding(horizontal = 20.dp)) {
                            GlassCard(Modifier.fillMaxWidth(), onClick = { nav.push(Screen.Safety) }) {
                                Text("🛡️ Safety tips", style = MaterialTheme.typography.titleMedium)
                                Spacer(Modifier.height(6.dp))
                                listOf(
                                    "Meet in a busy public place in daytime",
                                    "Check the item well before you pay",
                                    "Never send money or MoMo before seeing the item",
                                ).forEach { Text("•  $it", color = TextMid, style = MaterialTheme.typography.bodySmall) }
                            }
                        }
                    }
                } else {
                    item {
                        Box(Modifier.padding(horizontal = 20.dp)) {
                            GlassCard(Modifier.fillMaxWidth(), highlight = true) {
                                Text("📊 Your listing", style = MaterialTheme.typography.titleMedium)
                                Spacer(Modifier.height(8.dp))
                                Row {
                                    StatMini("${l.views}", "Views", Modifier.weight(1f))
                                    StatMini("${Repo.favoriteCount(l.id)}", "Saves", Modifier.weight(1f))
                                    StatMini("${Repo.conversations.count { it.listingId == l.id }}", "Chats", Modifier.weight(1f))
                                }
                                Spacer(Modifier.height(10.dp))
                                Text(
                                    "🗑 Delete listing", color = LibRedLight, style = MaterialTheme.typography.labelLarge,
                                    modifier = Modifier.bouncy { confirmDelete = true }.padding(vertical = 4.dp),
                                )
                            }
                        }
                    }
                }
                val similar = Repo.similar(l)
                if (similar.isNotEmpty()) {
                    item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("Similar items") } }
                    item { ListingCarousel(similar, nav) }
                }
            }
            // Bottom actions
            Box(
                Modifier.fillMaxWidth().background(Color(0xF20A1534)).padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = 16.dp),
            ) {
                when {
                    mine -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        GhostButton("✏️ Edit", Modifier.weight(1f), height = 56.dp) { nav.push(Screen.Sell(l.id)) }
                        if (l.status == "Active") {
                            GhostButton("🚀 Bump", Modifier.weight(1f), height = 56.dp) {
                                Repo.boost(l.id)
                                Toast.makeText(ctx, "Moved to the top of the feed!", Toast.LENGTH_SHORT).show()
                            }
                            GradientButton("Mark sold", Modifier.weight(1.3f)) { Repo.markSold(l.id, true) }
                        } else {
                            GradientButton("Relist item", Modifier.weight(1.6f)) { Repo.markSold(l.id, false) }
                        }
                    }
                    l.status == "Sold" -> GhostButton("This item has been sold", Modifier.fillMaxWidth(), color = TextMid) { }
                    else -> Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        GhostButton("📞", Modifier.width(56.dp), height = 56.dp) { openDial(ctx, l.sellerPhone) }
                        GhostButton("💰 Offer", Modifier.weight(1f), height = 56.dp) { offerOpen = true }
                        GradientButton("💬 Chat", Modifier.weight(1.2f)) { nav.push(Screen.Chat(Repo.openChat(l))) }
                    }
                }
            }
        }
        fullPhoto?.let { idx ->
            Box(
                Modifier.fillMaxSize().background(Color(0xF0000000)).bouncy { fullPhoto = null }.padding(16.dp),
                contentAlignment = Alignment.Center,
            ) { ListingImage(l, Modifier.fillMaxWidth().aspectRatio(0.8f), corner = 20.dp, index = idx) }
        }
    }

    if (offerOpen) {
        OfferDialog(l, onDismiss = { offerOpen = false }) { usd ->
            offerOpen = false
            val conv = Repo.openChat(l)
            Repo.sendMessage(conv, "", offerUsd = usd)
            nav.push(Screen.Chat(conv))
        }
    }
    if (confirmDelete) {
        AlertDialog(
            onDismissRequest = { confirmDelete = false },
            containerColor = Ink3,
            title = { Text("Delete listing?") },
            text = { Text("\"${l.title}\" and its photos will be removed.", color = TextMid) },
            confirmButton = {
                TextButton(onClick = {
                    confirmDelete = false
                    Repo.deleteListing(l.id)
                    nav.pop()
                }) { Text("Delete", color = LibRedLight) }
            },
            dismissButton = { TextButton(onClick = { confirmDelete = false }) { Text("Cancel", color = TextMid) } },
        )
    }
}

@Composable
fun Tag(text: String) {
    Text(
        text, style = MaterialTheme.typography.labelMedium, color = TextHi,
        modifier = Modifier.clip(RoundedCornerShape(50)).background(Color(0x1AFFFFFF)).padding(horizontal = 12.dp, vertical = 7.dp),
    )
}

@Composable
fun StatMini(value: String, label: String, modifier: Modifier) {
    Column(modifier, horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.titleLarge, color = TextHi)
        Text(label, style = MaterialTheme.typography.labelSmall, color = TextLo)
    }
}

@Composable
fun OfferDialog(l: Listing, onDismiss: () -> Unit, onSend: (Int) -> Unit) {
    var amount by remember { mutableStateOf(Repo.fromUsd((l.price * 0.9).toInt().coerceAtLeast(1)).toString()) }
    val v = amount.toIntOrNull() ?: 0
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Ink3,
        title = { Text("Make an offer") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Asking price: ${Repo.money(l.price)}", color = TextMid)
                HustleField(amount, { s -> amount = s.filter { c -> c.isDigit() }.take(8) }, "Your offer", keyboard = KeyboardType.Number, prefix = Repo.moneySymbol() + " ")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(0.95, 0.9, 0.8).forEach { f ->
                        HChip("${(f * 100).toInt()}%", false) { amount = Repo.fromUsd((l.price * f).toInt().coerceAtLeast(1)).toString() }
                    }
                }
            }
        },
        confirmButton = { TextButton(enabled = v > 0, onClick = { onSend(Repo.toUsd(v)) }) { Text("Send offer", color = LibRedLight) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = TextMid) } },
    )
}

// ======================= Seller profile =======================

@Composable
fun SellerProfileScreen(sellerId: String, nav: Nav) {
    val s = Repo.seller(sellerId)
    if (s == null) {
        NotFound(nav)
        return
    }
    val ctx = LocalContext.current
    val isMe = s.id == Repo.myId
    val all = Repo.bySeller(s.id)
    val active = all.filter { it.status == "Active" }
    val soldCount = all.count { it.status == "Sold" }
    val (rating, count) = Repo.sellerRating(s.id)
    val reviews = Repo.reviewsFor(s.id)
    var reviewing by remember { mutableStateOf(false) }

    SubScreen(if (isMe) "Your shop" else s.name, nav) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(bottom = 40.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
            item {
                Column(Modifier.fillMaxWidth().padding(horizontal = 20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    AppearScale { Avatar(s.name, 104.dp, s.photo, ring = true) }
                    Spacer(Modifier.height(10.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(s.name, style = MaterialTheme.typography.headlineSmall)
                        if (s.verified) Text("  ✔", color = Sky, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                    }
                    Text("📍 ${s.area}, ${s.county} · since ${s.memberSince}", color = TextMid)
                    Spacer(Modifier.height(6.dp))
                    RatingStars(rating, count)
                }
            }
            item {
                Row(Modifier.padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    GlassCard(Modifier.weight(1f), padding = 12.dp) { StatMini("${active.size}", "For sale", Modifier.fillMaxWidth()) }
                    GlassCard(Modifier.weight(1f), padding = 12.dp) { StatMini("$soldCount", "Sold", Modifier.fillMaxWidth()) }
                    GlassCard(Modifier.weight(1f), padding = 12.dp) { StatMini(if (count == 0) "–" else String.format(java.util.Locale.US, "%.1f", rating), "Rating", Modifier.fillMaxWidth()) }
                }
            }
            if (!isMe) {
                item {
                    Row(Modifier.padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        GhostButton("📞 Call", Modifier.weight(1f)) { openDial(ctx, s.phone) }
                        GhostButton("🟢 WhatsApp", Modifier.weight(1f)) { openWhatsApp(ctx, s.phone) }
                    }
                }
            }
            item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("For sale (${active.size})") } }
            if (active.isEmpty()) item { Text("No items for sale right now.", color = TextMid, modifier = Modifier.padding(horizontal = 20.dp)) }
            listingGrid(active, nav, "seller")
            item {
                Box(Modifier.padding(horizontal = 20.dp)) {
                    SectionHeader("Reviews ($count)", if (!isMe && !Repo.hasReviewed(s.id)) "Write a review" else null) { reviewing = true }
                }
            }
            if (reviews.isEmpty()) item { Text("No reviews yet.", color = TextMid, modifier = Modifier.padding(horizontal = 20.dp)) }
            items(reviews.size) { i ->
                val r = reviews[i]
                Box(Modifier.padding(horizontal = 20.dp)) {
                    GlassCard(Modifier.fillMaxWidth(), padding = 14.dp) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Avatar(r.author, 34.dp)
                            Spacer(Modifier.width(10.dp))
                            Text(r.author, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                            Text("★".repeat(r.rating), color = Amber)
                        }
                        Spacer(Modifier.height(6.dp))
                        Text(r.text, color = TextMid)
                    }
                }
            }
        }
    }
    if (reviewing) {
        ReviewDialog(s.name, onDismiss = { reviewing = false }) { stars, text ->
            Repo.addReview(s.id, stars, text)
            reviewing = false
        }
    }
}

@Composable
fun ReviewDialog(name: String, onDismiss: () -> Unit, onSubmit: (Int, String) -> Unit) {
    var stars by remember { mutableIntStateOf(5) }
    var text by remember { mutableStateOf("") }
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Ink3,
        title = { Text("Review $name") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    (1..5).forEach { i ->
                        Text("★", fontSize = 38.sp, color = if (i <= stars) Amber else Color(0x33FFFFFF), modifier = Modifier.bouncy { stars = i })
                    }
                }
                HustleField(text, { text = it.take(200) }, "How was the deal?", singleLine = false, minLines = 2)
            }
        },
        confirmButton = { TextButton(onClick = { onSubmit(stars, text.trim()) }) { Text("Submit", color = LibRedLight) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = TextMid) } },
    )
}

// ======================= Sell / edit =======================

@Composable
fun SellScreen(editId: String?, nav: Nav) {
    val existing = editId?.let { Repo.listing(it) }
    val user = Repo.currentUser
    var photos by rememberSaveable { mutableStateOf(existing?.photos ?: listOf()) }
    var title by rememberSaveable { mutableStateOf(existing?.title ?: "") }
    var cat by rememberSaveable { mutableStateOf(existing?.categoryId ?: Seed.categories.first().id) }
    var cond by rememberSaveable { mutableStateOf(existing?.condition ?: "Good") }
    var price by rememberSaveable { mutableStateOf(existing?.let { Repo.fromUsd(it.price).toString() } ?: "") }
    var negotiable by rememberSaveable { mutableStateOf(existing?.negotiable ?: true) }
    var desc by rememberSaveable { mutableStateOf(existing?.description ?: "") }
    var county by rememberSaveable { mutableStateOf(existing?.county ?: user?.county ?: "Montserrado") }
    var area by rememberSaveable { mutableStateOf(existing?.area ?: user?.area ?: "") }
    var delivery by rememberSaveable { mutableStateOf(existing?.delivery ?: false) }
    val amount = price.toIntOrNull() ?: 0
    val valid = title.isNotBlank() && amount > 0 && desc.isNotBlank()

    SubScreen(
        if (existing != null) "Edit listing" else "Sell an item", nav,
        bottomBar = {
            GradientButton(
                when {
                    !valid -> "Add title, price and description"
                    existing != null -> "Save changes"
                    else -> "Post for ${Repo.money(Repo.toUsd(amount))}"
                },
                Modifier.fillMaxWidth(), enabled = valid,
            ) {
                val usd = Repo.toUsd(amount)
                if (existing != null) {
                    Repo.updateListing(
                        existing.copy(
                            title = title.trim(), categoryId = cat, condition = cond, price = usd, negotiable = negotiable,
                            description = desc.trim(), county = county, area = area.ifBlank { county }, photos = photos, delivery = delivery,
                        ),
                    )
                    nav.pop()
                } else {
                    val l = Repo.postListing(title.trim(), cat, usd, negotiable, cond, desc.trim(), county, area.ifBlank { county }, photos, delivery)
                    nav.replace(Screen.Posted(l.id))
                }
            }
        },
    ) {
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            GlassCard(Modifier.fillMaxWidth(), highlight = photos.isEmpty()) {
                Text("📸 Photos (${photos.size}/8)", style = MaterialTheme.typography.titleMedium)
                Text("Add clear photos from different angles. The first photo is the cover.", color = TextMid, style = MaterialTheme.typography.bodySmall)
                Spacer(Modifier.height(10.dp))
                PhotoPickerRow(photos, max = 8) { photos = it }
            }
            HustleField(title, { title = it.take(70) }, "Title", placeholder = "e.g. Samsung Galaxy A54, 128GB")
            FieldLabel("Category")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Seed.categories.forEach { c -> HChip("${c.emoji} ${c.name}", cat == c.id) { cat = c.id } }
            }
            FieldLabel("Condition")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Seed.conditions.forEach { c -> HChip(c, cond == c) { cond = c } }
            }
            HustleField(price, { v -> price = v.filter { c -> c.isDigit() }.take(9) }, "Price", keyboard = KeyboardType.Number, prefix = Repo.moneySymbol() + " ")
            if (Repo.currency == "LRD" && amount > 0) Text("≈ US$${Repo.toUsd(amount)}", color = TextLo, style = MaterialTheme.typography.bodySmall)
            ToggleCard("🤝🏾", "Open to offers", "Buyers can send you price offers in chat.", negotiable) { negotiable = it }
            HustleField(desc, { desc = it.take(1000) }, "Description", placeholder = "Brand, model, size, how long you used it, any faults…", singleLine = false, minLines = 4)
            FieldLabel("Location")
            ChipRow(Seed.counties, county) { county = it }
            HustleField(area, { area = it.take(40) }, "Town / community", placeholder = "e.g. Sinkor")
            ToggleCard("🚚", "I can deliver", "Show buyers that delivery is possible.", delivery) { delivery = it }
            Spacer(Modifier.height(20.dp))
        }
    }
}

@Composable
fun ToggleCard(emoji: String, title: String, subtitle: String, on: Boolean, onChange: (Boolean) -> Unit) {
    GlassCard(Modifier.fillMaxWidth(), onClick = { onChange(!on) }, highlight = on) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(emoji, fontSize = 26.sp)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleMedium)
                Text(subtitle, color = TextMid, style = MaterialTheme.typography.bodySmall)
            }
            RackSwitch(on)
        }
    }
}

@Composable
fun RackSwitch(on: Boolean) {
    val x by androidx.compose.animation.core.animateDpAsState(if (on) 22.dp else 0.dp, spring(dampingRatio = Spring.DampingRatioMediumBouncy), label = "sw")
    val track by androidx.compose.animation.animateColorAsState(if (on) LibRed else Color(0x33FFFFFF), label = "track")
    Box(Modifier.width(52.dp).height(30.dp).clip(RoundedCornerShape(50)).background(track).padding(3.dp)) {
        Box(Modifier.padding(start = x).size(24.dp).clip(CircleShape).background(Color.White))
    }
}

@Composable
fun PostedScreen(listingId: String, nav: Nav) {
    val l = Repo.listing(listingId)
    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize().padding(28.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
            if (l != null) AppearScale { ListingImage(l, Modifier.size(170.dp), corner = 28.dp) }
            Spacer(Modifier.height(18.dp))
            GradientText("Your item is live!", MaterialTheme.typography.headlineMedium)
            Spacer(Modifier.height(8.dp))
            Text("Buyers can now find it and chat with you. Reply fast to sell faster.", color = TextMid, textAlign = TextAlign.Center)
            Spacer(Modifier.height(28.dp))
            GradientButton("View listing", Modifier.fillMaxWidth()) { nav.replace(Screen.ListingDetail(listingId)) }
            Spacer(Modifier.height(10.dp))
            GhostButton("Sell another item", Modifier.fillMaxWidth()) { nav.replace(Screen.Sell()) }
            Spacer(Modifier.height(10.dp))
            Text("Back to home", color = TextMid, modifier = Modifier.bouncy { nav.goTab(0) }.padding(8.dp))
        }
        Confetti()
    }
}
