@file:OptIn(ExperimentalLayoutApi::class)

package com.freedomstudio.rackit

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun ProfileTab(nav: Nav) {
    val user = Repo.currentUser ?: return
    var seg by rememberSaveable { mutableIntStateOf(0) }
    var dialog by remember { mutableStateOf<String?>(null) }
    var rateDraft by remember { mutableStateOf(Repo.lrdRate.toString()) }
    val mine = Repo.myListings()
    val active = mine.filter { it.status == "Active" }
    val sold = mine.filter { it.status == "Sold" }
    val saved = Repo.myFavorites()
    val (rating, count) = Repo.sellerRating(user.id)
    val pickPhoto = rememberSinglePhotoPicker { path ->
        user.photo?.let { Photos.delete(it) }
        Repo.setProfilePhoto(path)
    }
    val list = when (seg) {
        0 -> active
        1 -> sold
        else -> saved
    }

    LazyColumn(
        Modifier.fillMaxSize().statusBarsPadding(),
        contentPadding = PaddingValues(top = 16.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Profile", style = MaterialTheme.typography.headlineMedium, modifier = Modifier.weight(1f))
                CurrencyToggle()
            }
        }
        item {
            Box(Modifier.padding(horizontal = 20.dp)) {
                GlassCard(Modifier.fillMaxWidth(), highlight = true, padding = 20.dp) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(Modifier.bouncy(onClick = pickPhoto)) {
                            Avatar(user.name, 84.dp, user.photo, ring = true)
                            Box(
                                Modifier.align(Alignment.BottomEnd).size(28.dp).clip(CircleShape).background(LibRed),
                                contentAlignment = Alignment.Center,
                            ) { Icon(Icons.Filled.Edit, contentDescription = "Change photo", tint = Color.White, modifier = Modifier.size(15.dp)) }
                        }
                        Spacer(Modifier.width(16.dp))
                        Column(Modifier.weight(1f)) {
                            Text(user.name, style = MaterialTheme.typography.titleLarge)
                            Text("📍 ${user.area}, ${user.county}", color = TextMid, style = MaterialTheme.typography.bodySmall)
                            Spacer(Modifier.height(4.dp))
                            RatingStars(rating, count)
                        }
                    }
                    Spacer(Modifier.height(14.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        GhostButton("👀 My shop", Modifier.weight(1f), height = 46.dp) { nav.push(Screen.SellerProfile(user.id)) }
                        GradientButton("📸 Sell", Modifier.weight(1f), height = 46.dp) { nav.push(Screen.Sell()) }
                    }
                }
            }
        }
        item {
            Row(Modifier.padding(horizontal = 20.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                GlassCard(Modifier.weight(1f), padding = 12.dp) { StatMini("${active.size}", "Selling", Modifier.fillMaxWidth()) }
                GlassCard(Modifier.weight(1f), padding = 12.dp) { StatMini("${sold.size}", "Sold", Modifier.fillMaxWidth()) }
                GlassCard(Modifier.weight(1f), padding = 12.dp) { StatMini("${mine.sumOf { it.views }}", "Views", Modifier.fillMaxWidth()) }
            }
        }
        item {
            Box(Modifier.padding(horizontal = 20.dp)) {
                Segmented(listOf("Selling ${active.size}", "Sold ${sold.size}", "Saved ${saved.size}"), seg) { seg = it }
            }
        }
        if (list.isEmpty()) {
            item {
                when (seg) {
                    0 -> EmptyState("📦", "Nothing for sale yet", "Tap the + button to sell your first item. It's free!")
                    1 -> EmptyState("🏷️", "No sold items", "Mark an item as sold when the deal is done.")
                    else -> EmptyState("❤️", "No saved items", "Tap the heart on any item to save it for later.")
                }
            }
        }
        listingGrid(list, nav, "p$seg")
        item { Box(Modifier.padding(horizontal = 20.dp)) { SectionHeader("Settings") } }
        item {
            Box(Modifier.padding(horizontal = 20.dp)) {
                GlassCard(Modifier.fillMaxWidth(), padding = 6.dp) {
                    SettingRow("✏️", "Edit profile", "Name, county and town") { nav.push(Screen.EditProfile) }
                    SettingRow("💱", "Currency", if (Repo.currency == "LRD") "Liberian dollar (L$)" else "US dollar ($)") { Repo.toggleCurrency() }
                    SettingRow("📈", "Exchange rate", "US$1 = L$${Repo.lrdRate}") {
                        rateDraft = Repo.lrdRate.toString()
                        dialog = "rate"
                    }
                    SettingRow("🛡️", "Safety tips", "How to buy and sell safely") { nav.push(Screen.Safety) }
                }
            }
        }
        item {
            Box(Modifier.padding(horizontal = 20.dp)) {
                GlassCard(Modifier.fillMaxWidth(), padding = 6.dp) {
                    SettingRow("ℹ️", "About RackIt", "Version 1.0 · Built by Freedom Studio") { dialog = "about" }
                    SettingRow("🔄", "Reset demo data", "Restore the sample listings") { dialog = "reset" }
                    SettingRow("🚪", "Log out", "Log back in with your phone and PIN", danger = true) { dialog = "logout" }
                }
            }
        }
    }

    when (dialog) {
        "rate" -> SimpleDialog("Exchange rate", "Save", { rateDraft.toIntOrNull()?.let { Repo.updateRate(it) }; dialog = null }, { dialog = null }) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("How many Liberian dollars equal US$1? Prices are converted with this rate.", color = TextMid, style = MaterialTheme.typography.bodySmall)
                HustleField(rateDraft, { v -> rateDraft = v.filter { c -> c.isDigit() }.take(4) }, "L$ per US$1", keyboard = KeyboardType.Number)
            }
        }
        "about" -> SimpleDialog("About RackIt", "Close", { dialog = null }, { dialog = null }) {
            Text(
                "RackIt is Liberia's marketplace for second-hand and used items. Sell what you don't need and buy for less from people near you.\n\n" +
                    "This version keeps accounts and listings on this phone. A cloud backend can be added so everyone sees the same listings and chats live.",
                color = TextMid,
            )
        }
        "reset" -> SimpleDialog("Reset demo data?", "Reset", { Repo.resetDemo(); dialog = null }, { dialog = null }) {
            Text("Restores the sample listings and clears chats. Your account and your own listings are kept.", color = TextMid)
        }
        "logout" -> SimpleDialog("Log out?", "Log out", { dialog = null; Repo.logout() }, { dialog = null }) {
            Text("You'll need your phone number and PIN to log back in.", color = TextMid)
        }
    }
}

@Composable
private fun SettingRow(emoji: String, title: String, subtitle: String, danger: Boolean = false, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().bouncy(onClick = onClick).clip(RoundedCornerShape(18.dp)).padding(horizontal = 12.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(Modifier.size(40.dp).clip(RoundedCornerShape(12.dp)).background(Color(0x14FFFFFF)), contentAlignment = Alignment.Center) {
            Text(emoji, fontSize = 18.sp)
        }
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleSmall, color = if (danger) LibRedLight else TextHi)
            Text(subtitle, color = TextLo, style = MaterialTheme.typography.bodySmall)
        }
        Text("›", color = TextLo, fontSize = 22.sp)
    }
}

@Composable
fun SimpleDialog(title: String, confirm: String, onConfirm: () -> Unit, onDismiss: () -> Unit, body: @Composable () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Ink3,
        title = { Text(title) },
        text = body,
        confirmButton = { TextButton(onClick = onConfirm) { Text(confirm, color = LibRedLight) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Cancel", color = TextMid) } },
    )
}

@Composable
fun EditProfileScreen(nav: Nav) {
    val user = Repo.currentUser
    var name by rememberSaveable { mutableStateOf(user?.name ?: "") }
    var county by rememberSaveable { mutableStateOf(user?.county ?: "Montserrado") }
    var area by rememberSaveable { mutableStateOf(user?.area ?: "") }
    SubScreen(
        "Edit profile", nav,
        bottomBar = {
            GradientButton("Save", Modifier.fillMaxWidth(), enabled = name.isNotBlank()) {
                Repo.updateProfile(name, county, area)
                nav.pop()
            }
        },
    ) {
        Column(
            Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = 20.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            HustleField(name, { name = it.take(40) }, "Full name")
            FieldLabel("County")
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Seed.counties.forEach { c -> HChip(c, county == c) { county = c } }
            }
            HustleField(area, { area = it.take(40) }, "Town / community")
            Text("Phone: ${user?.phone ?: ""}", color = TextLo, style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
fun SafetyScreen(nav: Nav) {
    val tips = listOf(
        Triple("🏪", "Meet in public", "Choose a busy place in daytime: a supermarket, bank area, petrol station or a well-known junction. Bring a friend if you can."),
        Triple("🔍", "Inspect before you pay", "Test phones, laptops and generators. Check IMEI, battery, scratches and that everything works."),
        Triple("💵", "Pay on the spot", "Never send cash, Orange Money or MTN MoMo before you see the item. Count money in front of each other."),
        Triple("📄", "Ask for papers", "For cars and motorbikes, check the registration documents and that the seller's name matches."),
        Triple("💬", "Keep chats in RackIt", "Keep the conversation in the app so you have a record of what was agreed."),
        Triple("🚩", "Watch for red flags", "Prices that look too good, pressure to pay fast, or sellers who won't meet are warning signs."),
    )
    SubScreen("Trade safely", nav) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(start = 20.dp, end = 20.dp, bottom = 40.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Box(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(26.dp)).background(Brush.linearGradient(listOf(FlagBlue, Color(0xFF6A0A1F)))).padding(20.dp),
                ) {
                    Column {
                        Text("🛡️", fontSize = 40.sp)
                        Text("Buy and sell with confidence", style = MaterialTheme.typography.titleLarge, color = Color.White)
                        Text("Most deals go smoothly. These simple habits keep it that way.", color = Color.White.copy(alpha = 0.85f))
                    }
                }
            }
            items(tips.size) { i ->
                val (e, t, d) = tips[i]
                StaggerIn(i) {
                    GlassCard(Modifier.fillMaxWidth()) {
                        Row(verticalAlignment = Alignment.Top) {
                            Text(e, fontSize = 28.sp)
                            Spacer(Modifier.width(14.dp))
                            Column {
                                Text(t, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                                Text(d, color = TextMid, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
            }
        }
    }
}
