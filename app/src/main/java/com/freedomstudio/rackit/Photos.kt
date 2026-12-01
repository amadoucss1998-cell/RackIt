package com.freedomstudio.rackit

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream

/** Copies photos picked from the gallery into the app's own storage (resized), so they stay available. */
object Photos {
    private val cache = HashMap<String, ImageBitmap>()

    suspend fun importPhoto(ctx: Context, uri: Uri, maxSize: Int = 1280): String? = withContext(Dispatchers.IO) {
        try {
            val resolver = ctx.contentResolver
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            var sample = 1
            while (bounds.outWidth / (sample * 2) >= maxSize || bounds.outHeight / (sample * 2) >= maxSize) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            val bmp: Bitmap = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) }
                ?: return@withContext null
            val dir = File(ctx.filesDir, "photos").apply { mkdirs() }
            val file = File(dir, "p${System.currentTimeMillis()}.jpg")
            FileOutputStream(file).use { bmp.compress(Bitmap.CompressFormat.JPEG, 85, it) }
            file.absolutePath
        } catch (e: Exception) {
            null
        }
    }

    fun delete(path: String) {
        cache.remove(path)
        try {
            File(path).delete()
        } catch (_: Exception) {
        }
    }

    suspend fun load(path: String): ImageBitmap? {
        cache[path]?.let { return it }
        return withContext(Dispatchers.IO) {
            try {
                val opts = BitmapFactory.Options().apply { inSampleSize = 1 }
                BitmapFactory.decodeFile(path, opts)?.asImageBitmap()
            } catch (e: Exception) {
                null
            }
        }?.also { cache[path] = it }
    }
}

/** Loads a saved photo in the background. Returns null while loading or if missing. */
@Composable
fun rememberPhoto(path: String?): ImageBitmap? {
    var img by remember(path) { mutableStateOf<ImageBitmap?>(null) }
    LaunchedEffect(path) {
        img = if (path == null) null else Photos.load(path)
    }
    return img
}
