"""Devanagari to IAST and ASCII slugs (standard library only).

Mirrors the logic in site/assets/js/translit.js so that ids made on the
server, in the local editor and in GitHub Actions are the same.
"""
import re
import unicodedata

VIRAMA = "्"
NUKTA = "़"

VOWELS = {
    "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū",
    "ऋ": "ṛ", "ॠ": "ṝ", "ऌ": "ḷ", "ॡ": "ḹ", "ए": "e", "ऐ": "ai",
    "ओ": "o", "औ": "au", "ऎ": "e", "ऒ": "o",
}
MATRAS = {
    "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū", "ृ": "ṛ",
    "ॄ": "ṝ", "ॢ": "ḷ", "ॣ": "ḹ", "े": "e", "ै": "ai", "ो": "o",
    "ौ": "au", "ॆ": "e", "ॊ": "o",
}
CONSONANTS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ",
    "च": "c", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "ñ",
    "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
    "य": "y", "र": "r", "ल": "l", "ळ": "ḻ", "व": "v",
    "श": "ś", "ष": "ṣ", "स": "s", "ह": "h",
}
OTHERS = {
    "ं": "ṃ", "ः": "ḥ", "ँ": "m̐", "ऽ": "'", "ॐ": "oṃ",
    "।": "|", "॥": "||",
}
DIGITS = {chr(0x0966 + i): str(i) for i in range(10)}


def deva_to_iast(text):
    text = unicodedata.normalize("NFC", str(text or ""))
    out = []
    chars = list(text)
    i = 0
    while i < len(chars):
        ch = chars[i]
        if ch in CONSONANTS:
            out.append(CONSONANTS[ch])
            j = i + 1
            while j < len(chars) and chars[j] == NUKTA:
                j += 1
            nxt = chars[j] if j < len(chars) else ""
            if nxt == VIRAMA:
                i = j + 1
                continue
            if nxt in MATRAS:
                out.append(MATRAS[nxt])
                i = j + 1
                continue
            out.append("a")
            i = j
            continue
        if ch in VOWELS:
            out.append(VOWELS[ch])
        elif ch in OTHERS:
            out.append(OTHERS[ch])
        elif ch in DIGITS:
            out.append(DIGITS[ch])
        elif ch in (VIRAMA, NUKTA, "‌", "‍"):
            pass
        else:
            out.append(ch)
        i += 1
    return "".join(out)


def fold_ascii(text):
    """Strip diacritics so that 'nyāya' and 'nyaya' compare equal."""
    text = deva_to_iast(text)
    text = text.replace("ṛ", "ri").replace("ṝ", "ri").replace("ḷ", "li").replace("ḹ", "li")
    decomposed = unicodedata.normalize("NFD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower()


def slugify(name, fallback="item"):
    """Make a short ASCII id such as 'nyayasutrani' from a Sanskrit name."""
    slug = re.sub(r"[^a-z0-9]+", "", fold_ascii(name))
    return slug[:60] or fallback
