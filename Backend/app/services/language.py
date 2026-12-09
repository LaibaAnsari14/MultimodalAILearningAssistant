"""
Language support for the AI tutor: English, Roman Urdu and Urdu.

Flow for a question (see routers/tutor.py):
  1. detect()      - work out the question's language before anything else.
                     English -> the normal tutor flow.
  2. to_english()  - Roman Urdu / Urdu questions are translated to English, so
                     the search over the (English) course notes works.
  3. The tutor finds the notes and writes the answer in English, as usual.
  4. to_urdu()     - before it is shown, the answer is converted to Urdu (and
                     checked to really be Urdu / Roman Urdu), and two English
                     parts are added: the definition as the notes put it, and
                     how to answer the question in a quiz or exam.

Detection is a fast word-list check (no AI call). Only when the check is unsure
is the AI asked to decide.
"""

import logging
import re

from ..config import settings
from . import llm

log = logging.getLogger("curio.language")

ENGLISH, ROMAN_URDU, URDU = "english", "roman_urdu", "urdu"
LABELS = {ENGLISH: "English", ROMAN_URDU: "Roman Urdu", URDU: "Urdu"}

_URDU_SCRIPT = re.compile(r"[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]")
# Letters only Urdu uses (not Arabic / Persian): ٹ ڈ ڑ ں ھ ہ ۂ ے ۓ
_URDU_ONLY = re.compile(r"[ٹڈڑںھہۂےۓ]")
# Scripts of languages other than English and Urdu: Greek, Cyrillic, Armenian, Hebrew,
# Indic (Devanagari/Hindi, Bengali, Gurmukhi, Gujarati, Tamil, ...), Sinhala, Thai, Lao,
# Tibetan, Georgian, Hangul, Japanese kana and Chinese characters.
_OTHER_SCRIPT = re.compile(r"[Ͱ-ϿЀ-ӿԱ-֏֐-׿ऀ-෿฀-໿ༀ-࿿Ⴀ-ჿᄀ-ᇿ぀-ヿ㐀-鿿가-힯]")

ONLY_ENGLISH_URDU = "Please ask in English or Urdu (Urdu script or Roman Urdu). Other languages aren't supported."

# Common Roman Urdu words that are not English words (or are very rare in English).
_ROMAN_URDU_WORDS = {
    "kya", "kia", "hai", "hain", "hy", "he", "ho", "hota", "hoti", "hotay", "hote", "tha", "thi", "thay",
    "ka", "ki", "ke", "ko", "se", "sy", "mein", "main", "mai", "me", "par", "pe", "aur", "or", "ya", "bhi",
    "nahi", "nahin", "nai", "kyun", "kyon", "kyu", "kaise", "kaisay", "kese", "kesy", "kaun", "kon", "kab",
    "kahan", "kitna", "kitni", "kitne", "kis", "kisi", "jo", "jab", "agar", "lekin", "magar", "toh", "to",
    "batao", "bataen", "bataein", "btao", "samjhao", "samjhaen", "samjha", "samajh", "samjhain", "matlab",
    "yeh", "ye", "woh", "wo", "isko", "usko", "iska", "uska", "inka", "unka", "humein", "mujhe", "mujhy",
    "apne", "apna", "apni", "kar", "karo", "karta", "karti", "karte", "karna", "karein", "krna", "krte",
    "dena", "do", "liye", "lie", "wala", "wali", "wale", "sath", "saath", "baare", "bare", "farq", "fark",
    "kaam", "kam", "tarah", "tareeqa", "tariqa", "sawal", "jawab", "zaroori", "zaruri", "mushkil", "asaan",
    "acha", "achha", "theek", "thik", "chahiye", "chaiye", "sakta", "sakti", "sakte", "raha", "rahi", "rahe",
    "gaya", "gayi", "gaye", "diya", "kiya", "huwa", "hua", "hui", "hue", "kuch", "sab", "bohat", "bahut",
}
# Short words that are also English; they count only together with clearer Urdu words.
_AMBIGUOUS = {"me", "to", "or", "he", "do", "main", "kam", "par", "pe", "ho", "jo", "se", "ya", "ye"}


def is_supported(text: str) -> bool:
    """False when the text is written in a language other than English / Urdu:
    another script (Hindi Devanagari, Chinese, ...), or Arabic-script text with
    none of the letters only Urdu uses (Arabic, Persian)."""
    text = text or ""
    letters = re.sub(r"[\s\d\W_]", "", text)
    if letters and len(_OTHER_SCRIPT.findall(text)) >= max(2, len(letters) // 5):
        return False
    arabic_script = len(_URDU_SCRIPT.findall(text))
    if arabic_script >= 15 and not _URDU_ONLY.search(text):
        return False
    return True


def detect(text: str) -> str:
    """'english' | 'roman_urdu' | 'urdu'."""
    text = (text or "").strip()
    if not text:
        return ENGLISH
    if len(_URDU_SCRIPT.findall(text)) >= max(3, len(re.sub(r"\s", "", text)) // 4):
        return URDU
    words = re.findall(r"[a-zA-Z]+", text.lower())
    if not words:
        return ENGLISH
    strong = sum(1 for w in words if w in _ROMAN_URDU_WORDS and w not in _AMBIGUOUS)
    weak = sum(1 for w in words if w in _AMBIGUOUS)
    score = (strong + 0.5 * weak) / len(words)
    if strong >= 2 or (strong >= 1 and score >= 0.25):
        return ROMAN_URDU
    if strong == 0:
        return ENGLISH
    # One Urdu-looking word in an otherwise English question: let the model decide.
    try:
        verdict = llm.chat_json(
            "Identify the language of the student's message. Reply with JSON only: "
            '{"language": "english" | "roman_urdu" | "urdu"}. Roman Urdu is Urdu written with English letters, '
            'e.g. "BFS kya hota hai?".',
            text[:500], temperature=0,
        )
        lang = verdict.get("language") if isinstance(verdict, dict) else None
        return lang if lang in LABELS else ENGLISH
    except Exception:  # noqa: BLE001 - detection must never block the answer
        log.exception("Language detection failed; treating the question as English")
        return ENGLISH


_ROMANIZE_EXAMPLE = (
    'Urdu: "بی ایف ایس کیا ہوتا ہے اور یہ queue کیوں استعمال کرتا ہے؟"\n'
    'Roman Urdu: "BFS kya hota hai aur yeh queue kyun use karta hai?"'
)


def to_roman_urdu(text: str) -> str:
    """Urdu script -> Roman Urdu (same words, written in English letters, as
    Pakistani students type them). Used for voice questions, which Whisper writes
    in Urdu script. Checked, with one retry; returns the input if it fails."""
    if not text.strip() or not _URDU_SCRIPT.search(text):
        return text
    system = (
        "Rewrite the Urdu text in Roman Urdu: the SAME words written with English letters, the way "
        "Pakistani students type on their phones (e.g. kya, hai, kyun, mein, karta). This is transliteration, "
        "NOT translation: do not translate into English and do not change the meaning. Write English and "
        "technical words (BFS, queue, algorithm) in normal English spelling. Output only the Roman Urdu text.\n"
        f"Example:\n{_ROMANIZE_EXAMPLE}"
    )
    model = settings.tutor_translation_model or None
    for attempt in range(2):
        try:
            out = llm.chat_text(system, text[:2000], temperature=0 if attempt == 0 else 0.3, model=model)
        except Exception:  # noqa: BLE001 - never block the question
            log.exception("Roman Urdu conversion failed")
            break
        out = out.strip().strip('"').strip()
        if out.lower().startswith("roman urdu:"):
            out = out.split(":", 1)[1].strip().strip('"')
        if out and not _URDU_SCRIPT.search(out) and not _OTHER_SCRIPT.search(out):
            return out
        log.warning("Roman Urdu conversion came back in the wrong script (attempt %s)", attempt + 1)
    return text


def to_english(text: str, language: str) -> str:
    """Translate a Roman Urdu / Urdu question into clear English (technical terms kept)."""
    if language == ENGLISH or not text.strip():
        return text
    data = llm.chat_json(
        "Translate the student's question from "
        + ("Roman Urdu (Urdu written in English letters)" if language == ROMAN_URDU else "Urdu")
        + " into clear English. Keep technical terms, names, abbreviations and formulas exactly as written "
        '(e.g. BFS, heuristic, A*). Do not answer the question. Reply with JSON only: {"english": "..."}',
        text[:2000], temperature=0,
    )
    english = str((data or {}).get("english") or "").strip() if isinstance(data, dict) else ""
    return english or text


def output_script(language: str) -> str:
    """Script for the Urdu explanation: 'roman' or 'urdu'.
    TUTOR_URDU_SCRIPT=match (default) replies in the script the student used."""
    choice = settings.tutor_urdu_script
    if choice in ("roman", "urdu"):
        return choice
    return "urdu" if language == URDU else "roman"


_ROMAN_EXAMPLE = (
    'English: "BFS explores a graph level by level. It uses a queue and finds the shortest path when all steps cost the same."\n'
    'Roman Urdu: "BFS graph ko level by level explore karta hai. Yeh queue use karta hai, aur jab har step ki cost '
    'barabar ho to shortest path dhoond leta hai."'
)
_URDU_EXAMPLE = (
    'English: "BFS explores a graph level by level. It uses a queue."\n'
    'Urdu: "BFS گراف کو لیول بہ لیول ایکسپلور کرتا ہے۔ یہ queue استعمال کرتا ہے۔"'
)


def _looks_like(text: str, script: str) -> bool:
    """True if text is really written in the requested Urdu script (no AI call)."""
    if not text:
        return False
    if _OTHER_SCRIPT.search(text):  # e.g. the model drifted into Chinese mid-answer
        return False
    if script == "urdu":
        return len(_URDU_SCRIPT.findall(text)) >= len(re.sub(r"\s", "", text)) // 3
    words = re.findall(r"[a-zA-Z]+", text.lower())
    strong = sum(1 for w in words if w in _ROMAN_URDU_WORDS and w not in _AMBIGUOUS)
    return bool(words) and strong / len(words) >= 0.12


def _urdu_explanation(heading: str, paragraph: str, script: str) -> dict:
    """English heading + explanation -> Urdu (Roman or Urdu script). Verified, with one retry.

    Plain-text replies (not JSON mode): in testing, JSON mode made the model answer
    in English most of the time; plain text came back in the right script every time.
    TUTOR_TRANSLATION_MODEL can point this step at a stronger multilingual model.
    """
    target = "Roman Urdu (Urdu written in English letters, NOT English)" if script == "roman" else "Urdu script (اردو)"
    example = _ROMAN_EXAMPLE if script == "roman" else _URDU_EXAMPLE
    system = (
        f"Translate the tutor's text from English into {target} for a Pakistani university student. "
        "Keep technical terms (algorithm names, formulas, words like heuristic, queue, node) in English. "
        "Use simple, everyday Urdu. Do not add or remove facts.\n"
        "The first line of the input is a title and the rest is the explanation: keep the same layout "
        "(translated title on the first line, then the translated explanation). Output only the translation.\n"
        f"Example:\n{example}"
    )
    user = f"{heading.strip() or 'Answer'}\n\n{paragraph.strip()}"
    model = settings.tutor_translation_model or None
    for attempt in range(2):
        text = llm.chat_text(system, user, temperature=0.2 if attempt == 0 else 0.4, model=model)
        lines = [l.strip().strip('"*#: ') for l in text.strip().splitlines() if l.strip()]
        title, body = (lines[0], " ".join(lines[1:])) if len(lines) > 1 else ("", " ".join(lines))
        if _looks_like(body, script):
            return {"heading": title if _looks_like(title, script) or len(title.split()) <= 3 else "", "explanation": body}
        log.warning("Urdu conversion came back in the wrong language (attempt %s)", attempt + 1)
    return {"heading": "", "explanation": ""}


def to_urdu(question_en: str, relevance: str, answer: dict, excerpts: str, script: str) -> dict:
    """Convert the English tutor answer into Urdu and add English exam help.

    Two AI calls: (1) the Urdu explanation, checked to really be Urdu / Roman Urdu
    (retried once otherwise); (2) the English definition and exam-answer tip.
    Returns {heading, explanation, english_definition, exam_answer}; empty strings
    mean "keep the English version".
    """
    heading = str(answer.get("heading") or "")
    paragraph = str(answer.get("paragraph") or answer.get("answer") or "")
    urdu = _urdu_explanation(heading, paragraph, script)

    source_rule = (
        "english_definition must use the wording of the EXCERPTS from the student's notes, as closely as possible."
        if relevance == "grounded"
        else "The student's notes don't cover this, so english_definition is a short, standard textbook definition."
    )
    data = llm.chat_json(
        "You are CurioCortex, a university tutor. Using the ANSWER (and the EXCERPTS, if any), write two short parts in English. "
        f"Do not add facts that are not in the ANSWER or EXCERPTS. {source_rule}\n"
        "Reply with JSON only: "
        '{"english_definition": "1-2 sentence definition of the concept asked about", '
        '"exam_answer": "how to write this answer in a quiz or exam: the key points to mention, 2-4 short sentences"}',
        f"QUESTION: {question_en}\n\nANSWER: {heading}\n{paragraph}\n\nEXCERPTS FROM THE STUDENT'S NOTES:\n{excerpts or '(none)'}",
        temperature=0.2,
    )
    data = data if isinstance(data, dict) else {}
    return {
        **urdu,
        "english_definition": str(data.get("english_definition") or "").strip(),
        "exam_answer": str(data.get("exam_answer") or "").strip(),
    }


def refusal(script: str) -> dict:
    """Fixed 'irrelevant question' message in Urdu."""
    if script == "urdu":
        return {
            "heading": "یہ سوال آپ کے کورس سے متعلق نہیں",
            "text": "معذرت، یہ سوال آپ کے کورس میٹیریل سے بہت غیر متعلق ہے۔ آئیے کورس کے مواد پر ہی بات کرتے ہیں۔",
        }
    return {
        "heading": "Yeh sawal aap ke course se mutaliq nahi",
        "text": "Maazrat, yeh sawal aap ke course material se bohat ghair mutaliq hai. Chaliye course ke content par hi baat karte hain.",
    }


def not_in_notes(script: str) -> str:
    if script == "urdu":
        return "یہ معلومات آپ کے اپ لوڈ کیے گئے نوٹس میں موجود نہیں۔ اوپر دی گئی وضاحت عام معلومات ہے — اسے اپنے لیکچرز سے ملا لیں یا اپنے استاد سے پوچھیں۔"
    return ("Yeh maloomat aap ke upload kiye gaye notes mein maujood nahi. Upar di gayi wazahat aam maloomat hai — "
            "isay apne lectures se mila lein ya apne teacher se poochein.")
