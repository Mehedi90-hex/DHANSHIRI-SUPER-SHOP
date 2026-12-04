from .translations import BISMILLAH, UI_STRINGS


def dhanshiri_ui_context(request):
    lang = request.session.get("dhanshiri_lang", "en")
    if lang not in UI_STRINGS:
        lang = "en"
    dark_mode = request.session.get("dhanshiri_dark", False)
    return {
        "ui_lang": lang,
        "ui_dir": "rtl" if lang == "ar" else "ltr",
        "ui_dark": dark_mode,
        "t": UI_STRINGS[lang],
        "bismillah": BISMILLAH,
    }
