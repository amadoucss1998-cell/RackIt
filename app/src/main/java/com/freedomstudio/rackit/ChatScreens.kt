package com.freedomstudio.rackit

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

private fun chatTime(at: Long): String {
    val now = Calendar.getInstance()
    val then = Calendar.getInstance().apply { timeInMillis = at }
    val sameDay = now.get(Calendar.YEAR) == then.get(Calendar.YEAR) && now.get(Calendar.DAY_OF_YEAR) == then.get(Calendar.DAY_OF_YEAR)
    return SimpleDateFormat(if (sameDay) "HH:mm" else "d MMM", Locale.US).format(Date(at))
}

// ======================= Inbox =======================

@Composable
fun MessagesTab(nav: Nav) {
    val convs = Repo.myConversations()
    LazyColumn(
        Modifier.fillMaxSize().statusBarsPadding(),
        contentPadding = PaddingValues(start = 20.dp, end = 20.dp, top = 16.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("Messages", style = MaterialTheme.typography.headlineMedium, modifier = Modifier.weight(1f))
                LiberiaFlag(Modifier.size(width = 30.dp, height = 17.dp))
            }
        }
        if (convs.isEmpty()) {
            item {
                EmptyState(
                    "💬", "No chats yet",
                    "Open any item and tap \"Chat\" to talk to the seller.",
                )
            }
        }
        items(convs.size) { i ->
            val c = convs[i]
            StaggerIn(i) { ConversationRow(c) { nav.push(Screen.Chat(c.id)) } }
        }
    }
}

@Composable
private fun ConversationRow(c: Conversation, onClick: () -> Unit) {
    val last = Repo.lastMessage(c.id)
    val unread = Repo.unread(c.id)
    val name = Repo.otherName(c)
    val isTyping = Repo.typing[c.id] == true
    GlassCard(Modifier.fillMaxWidth(), onClick = onClick, padding = 14.dp, highlight = unread > 0) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            val listing = Repo.listing(c.listingId)
            Box(Modifier.size(58.dp)) {
                if (listing != null) ListingImage(listing, Modifier.size(54.dp), corner = 16.dp) else Avatar(name, 54.dp)
                Box(Modifier.align(Alignment.BottomEnd)) { Avatar(name, 24.dp, Repo.otherPhoto(c)) }
            }
            Spacer(Modifier.size(12.dp))
            Column(Modifier.weight(1f)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(name, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                    if (last != null) Text(chatTime(last.at), color = TextLo, style = MaterialTheme.typography.labelSmall)
                }
                Text(c.title, color = LibRedLight, style = MaterialTheme.typography.labelMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        when {
                            isTyping -> "typing…"
                            last == null -> "Say hello 👋🏾"
                            last.offer != null -> (if (last.fromId == Repo.myId) "You offered " else "Offer: ") + Repo.money(last.offer)
                            last.photo != null && last.text.isBlank() -> "📷 Photo"
                            else -> (if (last.fromId == Repo.myId) "You: " else "") + last.text
                        },
                        color = if (unread > 0 || isTyping) TextHi else TextMid,
                        style = MaterialTheme.typography.bodyMedium,
                        maxLines = 1, overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f),
                    )
                    if (unread > 0) {
                        Box(
                            Modifier.size(22.dp).clip(CircleShape).background(LibRed),
                            contentAlignment = Alignment.Center,
                        ) { Text("$unread", color = Color.White, style = MaterialTheme.typography.labelSmall) }
                    }
                }
            }
        }
    }
}

// ======================= Chat =======================

@Composable
fun ChatScreen(convId: String, nav: Nav) {
    val c = Repo.conversation(convId)
    if (c == null) {
        NotFound(nav)
        return
    }
    val ctx = LocalContext.current
    val msgs = Repo.messagesFor(convId)
    val isTyping = Repo.typing[convId] == true
    var draft by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()
    val name = Repo.otherName(c)
    val attach = rememberSinglePhotoPicker { path -> Repo.sendMessage(convId, "", path) }
    var offerOpen by remember { mutableStateOf(false) }

    LaunchedEffect(msgs.size, isTyping) {
        Repo.markRead(convId)
        val count = msgs.size + (if (isTyping) 1 else 0) + 1
        listState.animateScrollToItem((count - 1).coerceAtLeast(0))
    }

    Box(Modifier.fillMaxSize().background(Ink)) {
        AnimatedBackdrop()
        Column(Modifier.fillMaxSize().imePadding()) {
            // Header
            Row(
                Modifier.fillMaxWidth().background(Color(0xE60A1534)).padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                CircleIconButton(Icons.AutoMirrored.Filled.ArrowBack, "Back", nav.pop)
                Spacer(Modifier.size(10.dp))
                Avatar(name, 42.dp, Repo.otherPhoto(c))
                Spacer(Modifier.size(10.dp))
                Column(Modifier.weight(1f)) {
                    Text(name, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        if (isTyping) "typing…" else c.title,
                        color = if (isTyping) Mint else TextLo,
                        style = MaterialTheme.typography.labelSmall,
                        maxLines = 1, overflow = TextOverflow.Ellipsis,
                    )
                }
                CircleIconButton(Icons.Filled.Phone, "Call") { openDial(ctx, Repo.otherPhone(c)) }
                Spacer(Modifier.size(8.dp))
                Box(
                    Modifier.size(44.dp).bouncy { openWhatsApp(ctx, Repo.otherPhone(c)) }.clip(CircleShape).background(Color(0x14FFFFFF)),
                    contentAlignment = Alignment.Center,
                ) { Text("🟢", fontSize = 16.sp) }
            }
            FlagStripes(Modifier.fillMaxWidth().height(3.dp))
            Repo.listing(c.listingId)?.let { l ->
                Row(
                    Modifier.fillMaxWidth().bouncy { nav.push(Screen.ListingDetail(l.id)) }.background(Color(0xCC0A1534)).padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    ListingImage(l, Modifier.size(46.dp), corner = 12.dp)
                    Spacer(Modifier.size(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(l.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(Repo.money(l.price) + if (l.status == "Sold") "  ·  SOLD" else "", color = if (l.status == "Sold") LibRedLight else Mint, style = MaterialTheme.typography.labelLarge)
                    }
                    if (l.sellerId != Repo.myId && l.status == "Active") {
                        Text(
                            "💰 Offer", color = Color.White, style = MaterialTheme.typography.labelLarge,
                            modifier = Modifier.bouncy { offerOpen = true }.clip(RoundedCornerShape(50)).background(LibRed).padding(horizontal = 12.dp, vertical = 7.dp),
                        )
                    }
                }
            }

            LazyColumn(
                Modifier.weight(1f).fillMaxWidth(),
                state = listState,
                contentPadding = PaddingValues(horizontal = 14.dp, vertical = 14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                item {
                    Column(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                        Text(
                            "🔒 Chat about \"${c.title}\". Meet in a public place and pay only after you see the item.",
                            color = TextLo, style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.clip(RoundedCornerShape(12.dp)).background(Color(0x14FFFFFF)).padding(horizontal = 12.dp, vertical = 8.dp),
                        )
                    }
                }
                items(msgs.size, key = { msgs[it].id }) { i ->
                    val m = msgs[i]
                    val mine = m.fromId == Repo.myId
                    val showTime = i == msgs.lastIndex || msgs[i + 1].fromId != m.fromId || msgs[i + 1].at - m.at > 5 * 60_000
                    Bubble(m, mine, showTime)
                }
                if (isTyping) item { TypingBubble() }
            }

            if (msgs.size < 4) {
                androidx.compose.foundation.lazy.LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                ) {
                    val quick = if (Repo.listing(c.listingId)?.sellerId == Repo.myId) {
                        listOf("Yes, it's available 👍🏾", "Price is fixed, sorry.", "Where can we meet?", "I can deliver.")
                    } else {
                        listOf("Is this still available?", "What's your last price?", "Where can we meet?", "Can you deliver?")
                    }
                    items(quick.size) { i -> HChip(quick[i], false) { Repo.sendMessage(convId, quick[i]) } }
                }
            }
            // Input bar
            Row(
                Modifier.fillMaxWidth().background(Color(0xF20A1534)).padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    Modifier.size(44.dp).bouncy(onClick = attach).clip(CircleShape).background(Color(0x14FFFFFF)),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Add, contentDescription = "Send photo", tint = TextHi) }
                Spacer(Modifier.size(8.dp))
                Box(
                    Modifier.weight(1f).heightIn(min = 46.dp).clip(RoundedCornerShape(23.dp)).background(Color(0x14FFFFFF))
                        .border(1.dp, Stroke, RoundedCornerShape(23.dp)).padding(horizontal = 16.dp, vertical = 12.dp),
                    contentAlignment = Alignment.CenterStart,
                ) {
                    if (draft.isEmpty()) Text("Type a message…", color = TextLo, style = MaterialTheme.typography.bodyMedium)
                    BasicTextField(
                        value = draft,
                        onValueChange = { draft = it.take(1000) },
                        textStyle = MaterialTheme.typography.bodyMedium.copy(color = TextHi),
                        cursorBrush = SolidColor(LibRedLight),
                        maxLines = 5,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
                Spacer(Modifier.size(8.dp))
                val canSend = draft.isNotBlank()
                Box(
                    Modifier.size(46.dp).bouncy(enabled = canSend) {
                        Repo.sendMessage(convId, draft)
                        draft = ""
                    }.clip(CircleShape)
                        .background(if (canSend) Brush.linearGradient(listOf(LibBlue, LibRed)) else SolidColor(Color(0x14FFFFFF))),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = if (canSend) Color.White else TextLo, modifier = Modifier.size(20.dp)) }
            }
        }
    }
    if (offerOpen) {
        Repo.listing(c.listingId)?.let { l ->
            OfferDialog(l, onDismiss = { offerOpen = false }) { usd ->
                offerOpen = false
                Repo.sendMessage(convId, "", offerUsd = usd)
            }
        }
    }
}

@Composable
private fun Bubble(m: Message, mine: Boolean, showTime: Boolean) {
    val shape = if (mine) RoundedCornerShape(20.dp, 20.dp, 6.dp, 20.dp) else RoundedCornerShape(20.dp, 20.dp, 20.dp, 6.dp)
    var shown by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { shown = true }
    AnimatedVisibility(visible = shown, enter = fadeIn(tween(250)), exit = fadeOut()) {
        Column(Modifier.fillMaxWidth(), horizontalAlignment = if (mine) Alignment.End else Alignment.Start) {
            Column(
                Modifier.widthIn(max = 290.dp).clip(shape)
                    .background(
                        when {
                            m.offer != null -> Brush.linearGradient(listOf(Color(0xFFB45309), Amber))
                            mine -> Brush.linearGradient(listOf(LibBlue, Color(0xFF1A3FB0)))
                            else -> Brush.linearGradient(listOf(Color(0xFF1A2A5A), Color(0xFF14224B)))
                        },
                    )
                    .padding(if (m.photo != null) 6.dp else 0.dp),
            ) {
                if (m.offer != null) {
                    Column(Modifier.padding(horizontal = 16.dp, vertical = 12.dp)) {
                        Text(if (mine) "💰 You offered" else "💰 Offer received", color = Color.White.copy(alpha = 0.85f), style = MaterialTheme.typography.labelMedium)
                        Text(Repo.money(m.offer), color = Color.White, style = MaterialTheme.typography.headlineSmall)
                    }
                }
                if (m.photo != null) PhotoBox(m.photo, Modifier.size(220.dp), corner = 16.dp)
                if (m.text.isNotBlank()) {
                    Text(
                        m.text,
                        color = Color.White,
                        style = MaterialTheme.typography.bodyLarge,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                    )
                }
            }
            if (showTime) {
                Text(
                    chatTime(m.at) + if (mine) "  ✓✓" else "",
                    color = TextLo,
                    style = MaterialTheme.typography.labelSmall,
                    modifier = Modifier.padding(top = 3.dp, start = 6.dp, end = 6.dp, bottom = 4.dp),
                )
            }
        }
    }
}

@Composable
private fun TypingBubble() {
    val t = rememberInfiniteTransition(label = "typing")
    Row(
        Modifier.clip(RoundedCornerShape(20.dp, 20.dp, 20.dp, 6.dp)).background(Color(0xFF1A2A5A)).padding(horizontal = 16.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        repeat(3) { i ->
            val a by t.animateFloat(
                0.25f, 1f,
                infiniteRepeatable(tween(500, delayMillis = i * 150), RepeatMode.Reverse),
                label = "dot$i",
            )
            Box(Modifier.size(8.dp).graphicsLayer { alpha = a }.clip(CircleShape).background(Color.White))
        }
    }
}
