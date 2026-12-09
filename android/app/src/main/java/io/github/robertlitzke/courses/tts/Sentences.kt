package io.github.robertlitzke.courses.tts

/**
 * Splits English text into sentences for the voice, which paces better with our own pause between
 * sentences than with its own. From Copiosa, with English abbreviations in place of its Spanish and
 * Portuguese ones. Leans towards splitting: a spurious split only adds a short pause.
 */
object Sentences {

    fun split(text: String): List<String> {
        val segments = ArrayList<String>()
        for (rawLine in text.split('\n')) {
            val line = rawLine.trim()
            if (line.isEmpty()) continue
            var start = 0
            var i = 0
            while (i < line.length) {
                if (line[i] == '.' || line[i] in TERMINATORS) {
                    var end = i
                    while (end + 1 < line.length && (line[end + 1] == '.' || line[end + 1] in TERMINATORS)) end++
                    // A closing quote or bracket belongs to the sentence it ends.
                    while (end + 1 < line.length && line[end + 1] in CLOSERS) end++
                    val next = line.getOrNull(end + 1)
                    val atBoundary = next == null || next.isWhitespace()
                    val abbrev = line[i] == '.' && end == i && endsWithAbbrev(line, start, i)
                    if (atBoundary && !abbrev) {
                        segments += line.substring(start, end + 1).trim()
                        var k = end + 1
                        while (k < line.length && line[k].isWhitespace()) k++
                        start = k
                        i = k
                        continue
                    }
                    i = end + 1
                } else {
                    i++
                }
            }
            if (start < line.length) segments += line.substring(start).trim()
        }
        val cleaned = segments.filter { it.isNotEmpty() }
        return if (cleaned.size <= 1) listOfNotNull(text.trim().ifBlank { null }) else cleaned
    }

    private fun endsWithAbbrev(line: String, start: Int, dotIndex: Int): Boolean {
        var b = dotIndex - 1
        while (b >= start && !line[b].isWhitespace()) b--
        val token = line.substring(b + 1, dotIndex + 1).lowercase().trimStart('(', '"', '“')
        // A single capital and a dot is an initial ("J. Harlen Bretz"), not a sentence end.
        if (token.length == 2 && token[0].isLetter()) return true
        return token in ABBREVIATIONS
    }

    private const val TERMINATORS = "!?…"
    private const val CLOSERS = "\"'”’)]"

    private val ABBREVIATIONS = setOf(
        "mr.", "mrs.", "ms.", "dr.", "prof.", "st.", "mt.", "ft.", "jr.", "sr.",
        "e.g.", "i.e.", "etc.", "vs.", "ca.", "approx.", "no.", "fig.", "c.",
    )
}
