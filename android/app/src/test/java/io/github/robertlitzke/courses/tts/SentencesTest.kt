package io.github.robertlitzke.courses.tts

import org.junit.Assert.assertEquals
import org.junit.Test

class SentencesTest {
    @Test
    fun splitsAtSentenceEnds() {
        assertEquals(
            listOf("Rocks fold.", "Then they break!", "Why?"),
            Sentences.split("Rocks fold. Then they break! Why?"),
        )
    }

    @Test
    fun keepsDecimalsAbbreviationsAndInitials() {
        assertEquals(
            listOf("J. Harlen Bretz saw 3.5 m of gravel, e.g. at Dry Falls.", "It was 1923."),
            Sentences.split("J. Harlen Bretz saw 3.5 m of gravel, e.g. at Dry Falls. It was 1923."),
        )
    }

    @Test
    fun keepsAClosingQuoteWithItsSentence() {
        assertEquals(
            listOf("He called it “the Spokane Flood.”", "Nobody agreed."),
            Sentences.split("He called it “the Spokane Flood.” Nobody agreed."),
        )
    }
}
