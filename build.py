"""Build every page of the site in every language.

Sources live in _src/ (the leading underscore keeps them off GitHub Pages):
  layout.html     shared head, menu, language switch and footer
  pages/*.html    the <main> of each page, with {{key}} placeholders
  i18n/*.json     one translation file per language
  data/stats.json KvK figures shown on the stats page
The game is hand-written in js/game/ and css/game.css: only its page is built here.

sitemap.xml and robots.txt are generated too. social.jpg is the preview shown when a link is shared.
English is written to the repository root, other languages to their own folder (fr/, es/, ru/).
Run: python3 build.py
"""
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "_src"
SITE_URL = "https://rok-3601-kingdom.github.io/"
LANGUAGES = ["en", "fr", "es", "ru"]  # The first one is served from the root.
LANGUAGE_NAMES = {"en": "EN · English", "fr": "FR · Français", "es": "ES · Español", "ru": "RU · Русский"}
PAGES = ["index", "recruitment", "stats", "rules", "leadership", "game"]
NAV_PAGES = ["recruitment", "stats", "rules", "leadership", "game"]
KINGDOM_OPENED = datetime(2024, 8, 20, 18, 36, tzinfo=timezone.utc)
METRICS = ["kp", "deads", "acclaim", "heals"]
PLACEHOLDER = re.compile(r"\{\{(\w+)\}\}")
# Translations may hold placeholders themselves, like {{migration_date}}: a few passes resolve them.
MAX_RENDER_PASSES = 3


def language_folder(lang):
    return "" if lang == LANGUAGES[0] else f"{lang}/"


def render(template, values):
    for _ in range(MAX_RENDER_PASSES):
        template = PLACEHOLDER.sub(lambda match: lookup(values, match.group(1)), template)
    leftover = PLACEHOLDER.search(template)
    if leftover:
        raise ValueError(f"Unresolved placeholder {leftover.group(0)} for language {values['html_lang']}")
    return template


def lookup(values, key):
    if key not in values:
        raise KeyError(f"No value for {{{{{key}}}}} in language {values['html_lang']}")
    return str(values[key])


def short_number(value):
    """Game-style figures: 11.87B, 80.39M, 382K."""
    for limit, suffix in ((1e9, "B"), (1e6, "M")):
        if value >= limit:
            return f"{value / limit:.2f}".rstrip("0").rstrip(".") + suffix
    if value >= 1e3:
        return f"{value / 1e3:.0f}K"
    return f"{value:,.0f}"


def kingdom_age_label(t):
    years = (datetime.now(timezone.utc) - KINGDOM_OPENED).days / 365.25
    years_label = f"{years:.1f}".replace(".", t["decimal_separator"])
    return t["home_opened_template"].replace("{date}", t["home_opened_date"]).replace("{years}", years_label)


def stat_tile(label, value, tooltip=""):
    return f'''        <div class="stat-tile">
          <span class="stat-label">{label}{tooltip}</span>
          <strong class="stat-value">{short_number(value)}</strong>
        </div>'''


def deaths_tooltip(t, deaths_by_troop):
    rows = "\n".join(
        f'              <tr><th scope="row">{t["troop_" + row["troop"]]}</th>'
        f'<td>{short_number(row["t4"])}</td><td>{short_number(row["t5"])}</td><td>{short_number(row["t4"] + row["t5"])}</td></tr>'
        for row in deaths_by_troop)
    total_t4 = sum(row["t4"] for row in deaths_by_troop)
    total_t5 = sum(row["t5"] for row in deaths_by_troop)
    return f'''<span class="info" tabindex="0" aria-label="{t["deads_tooltip_label"]}">ⓘ
            <span class="tile-tooltip" role="tooltip">
            <table>
              <thead><tr><th>{t["metric_deads"]}</th><th>T4</th><th>T5</th><th>{t["total"]}</th></tr></thead>
              <tbody>
{rows}
              </tbody>
              <tfoot><tr><th scope="row">T4 + T5</th><td>{short_number(total_t4)}</td><td>{short_number(total_t5)}</td><td>{short_number(total_t4 + total_t5)}</td></tr></tfoot>
            </table>
            </span></span>'''


def chart_title(t, metric):
    return t["metric_kp_short"] if metric == "kp" else t["metric_" + metric]


def season_chart(t, metric, seasons):
    max_value = max(season[metric] for season in seasons)
    title = chart_title(t, metric)
    bars = "\n".join(f'''            <div class="vbar" title="{season['season']} · {title}: {short_number(season[metric])}">
              <span class="vbar-value">{short_number(season[metric])}</span>
              <span class="vbar-fill" style="height:{season[metric] / max_value * 100:.1f}%"></span>
            </div>''' for season in seasons)
    labels = "\n".join(f'            <span>{season["season"]}</span>' for season in seasons)
    return f'''        <figure class="chart-card mini">
          <figcaption><h3>{title}</h3><span>{t["hint_" + metric]}</span></figcaption>
          <div class="vchart">
{bars}
          </div>
          <div class="vchart-labels">
{labels}
          </div>
        </figure>'''


def season_row(t, season):
    cells = "".join(f'<td class="num">{short_number(season[metric])}</td>' for metric in METRICS)
    return f'            <tr><td>{season["season"]}</td><td>{t["stats_dates_" + season["season"]]}</td>{cells}</tr>'


def stats_values(t, stats):
    current = stats["current"]
    tiles = [stat_tile(t["metric_kp"], current["kp"]),
             stat_tile(t["metric_deads"], current["deads"], deaths_tooltip(t, stats["deaths_by_troop"])),
             stat_tile(t["metric_acclaim"], current["acclaim"]),
             stat_tile(t["metric_heals"], current["heals"])]
    return {
        "stats_tiles": "\n".join(tiles),
        "stats_charts": "\n".join(season_chart(t, metric, stats["seasons"]) for metric in METRICS),
        "stats_rows": "\n".join(season_row(t, season) for season in stats["seasons"]),
    }


def nav_items(t, page):
    items = []
    for nav_page in NAV_PAGES:
        current = ' class="active" aria-current="page"' if nav_page == page else ""
        items.append(f'          <li><a href="{nav_page}.html"{current}>{t["nav_" + nav_page]}</a></li>')
    return "\n".join(items)


def lang_options(lang, page, root):
    options = []
    for other in LANGUAGES:
        selected = " selected" if other == lang else ""
        href = f"{root}{language_folder(other)}{page}.html"
        options.append(f'          <option value="{href}" lang="{other}"{selected}>{LANGUAGE_NAMES[other]}</option>')
    return "\n".join(options)


def page_url(lang, page):
    """The home page is known by its folder, so search engines don't see it twice."""
    return SITE_URL + language_folder(lang) + ("" if page == "index" else f"{page}.html")


def alternate_links(page):
    links = [f'  <link rel="alternate" hreflang="{other}" href="{page_url(other, page)}">' for other in LANGUAGES]
    links.append(f'  <link rel="alternate" hreflang="x-default" href="{page_url(LANGUAGES[0], page)}">')
    return "\n".join(links)


def structured_data(lang, page):
    """Google reads the site name from the site's home page only."""
    if page != "index" or lang != LANGUAGES[0]:
        return ""
    data = {"@context": "https://schema.org", "@type": "WebSite", "name": "Kingdom 3601",
            "alternateName": ["Rise of Kingdoms Kingdom 3601", "RoK 3601"], "url": SITE_URL}
    return f'  <script type="application/ld+json">{json.dumps(data)}</script>'


def write_crawler_files():
    urls = "\n".join(f"  <url><loc>{page_url(lang, page)}</loc></url>" for lang in LANGUAGES for page in PAGES)
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n', encoding="utf-8")
    (ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}sitemap.xml\n", encoding="utf-8")


def content_version(paths):
    """Changes with the files, so browsers never keep an old copy after a deploy."""
    digest = hashlib.sha256()
    for path in paths:
        digest.update(path.read_bytes())
    return digest.hexdigest()[:8]


def game_values(root):
    modules = sorted((ROOT / "js" / "game").rglob("*.js"))
    version = content_version([*modules, ROOT / "css" / "game.css", *sorted((ROOT / "audio").glob("*.m4a"))])
    urls = [f"{root or './'}{module.relative_to(ROOT).as_posix()}" for module in modules]
    # Modules import each other by plain path: the import map adds the version to every one of them.
    import_map = {"imports": {url: f"{url}?v={version}" for url in urls}}
    return {"game_version": version, "game_import_map": json.dumps(import_map, indent=2)}


def load_json(path):
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def check_same_keys(translations):
    reference = set(translations[LANGUAGES[0]])
    for lang, t in translations.items():
        missing, extra = reference - set(t), set(t) - reference
        if missing or extra:
            raise KeyError(f"{lang}.json differs from {LANGUAGES[0]}.json: missing {sorted(missing)}, extra {sorted(extra)}")


def build():
    layout = (SRC / "layout.html").read_text(encoding="utf-8")
    pages = {page: (SRC / "pages" / f"{page}.html").read_text(encoding="utf-8") for page in PAGES}
    stats = load_json(SRC / "data" / "stats.json")
    translations = {lang: load_json(SRC / "i18n" / f"{lang}.json") for lang in LANGUAGES}
    check_same_keys(translations)
    css_version = content_version([ROOT / "css" / "style.css"])

    for lang, t in translations.items():
        root = "../" if language_folder(lang) else ""
        out_dir = ROOT / language_folder(lang)
        out_dir.mkdir(exist_ok=True)
        language_values = {**t, **stats_values(t, stats), **game_values(root),
                           "root": root,
                           "site_url": SITE_URL,
                           "css_version": css_version,
                           "kingdom_opened_iso": KINGDOM_OPENED.strftime("%Y-%m-%dT%H:%M:%SZ"),
                           "home_opened_static": kingdom_age_label(t)}
        for page, page_template in pages.items():
            values = {**language_values,
                      "page_title": t["title_" + page],
                      "page_description": t["description_" + page],
                      "page_url": page_url(lang, page),
                      "structured_data": structured_data(lang, page),
                      "nav_items": nav_items(t, page),
                      "lang_options": lang_options(lang, page, root),
                      "alternate_links": alternate_links(page)}
            values["main"] = render(page_template, values)
            (out_dir / f"{page}.html").write_text(render(layout, values), encoding="utf-8")
        print(f"{lang}: {len(pages)} pages written to /{language_folder(lang)}")
    write_crawler_files()


if __name__ == "__main__":
    build()
