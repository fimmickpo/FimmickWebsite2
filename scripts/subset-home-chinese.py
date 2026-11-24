"""Build Chinese home font slices with fonttools 4.60.2 and brotli 1.1.0.

Pass the Noto Sans TC variable master from google/fonts/ofl/notosanstc, verified by
SHA-256 below. The Latin and other route fonts are independent of these files.
"""
import hashlib
import json
from html.parser import HTMLParser
from pathlib import Path
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'public/assets/hero'
CATALOG = json.loads((ROOT / 'content/v52/catalog.json').read_text(encoding='utf-8'))
MASTER_HASH = '864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f'


class Text(HTMLParser):
    def __init__(self, markup):
        super().__init__()
        self.characters = set()
        self.feed(markup)

    def handle_data(self, data):
        self.characters.update(ord(char) for char in data if ord(char) >= 32)


def hero_chars(doc):
    markup = doc['main'].split('</section>', 1)[0]
    captions = doc['heroCaptions']
    return Text(markup + ' '.join([*captions['opening'], captions['play'], captions['preparation'], captions['decision']])).characters


def write_face(source, filename, characters, family, weights):
    face = TTFont(source, recalcTimestamp=False)
    points = sorted(characters & set(face.getBestCmap()))
    if not points:
        raise ValueError(f'Empty font coverage for {filename}')
    options = subset.Options()
    # Homepage type is horizontal. Keep shaping, kerning and locale forms.
    options.layout_features = [feature for feature in options.layout_features if feature not in ('vert', 'vrt2')]
    options.name_IDs = ['*']
    options.name_languages = ['*']
    cut = subset.Subsetter(options=options)
    cut.populate(unicodes=points)
    cut.subset(face)
    face.flavor = 'woff2'
    face.save(ASSETS / filename)
    ranges = ','.join(f'U+{point:X}' for point in points)
    return f'@font-face{{font-family:"{family}";src:url("/assets/hero/{filename}") format("woff2");font-weight:{weights};font-style:normal;font-display:swap;unicode-range:{ranges}}}\n'


master = Path(sys.argv[1])
if hashlib.sha256(master.read_bytes()).hexdigest() != MASTER_HASH:
    raise ValueError('Expected the Noto Sans TC 2.004 master matching the self-hosted faces')
hant = CATALOG['pages']['home']['zh-hant']
hans = CATALOG['hans']['home']
# The public render replaces the catalogue's consultation link text after loading it.
email_labels = json.loads((ROOT / 'content/v52/consultation-email.json').read_text(encoding='utf-8'))
critical = hero_chars(hant) | Text(email_labels['zh-hant']).characters
body = Text(hant['main'] + CATALOG['chrome']['zh-hant']).characters - critical
body_css = write_face(master, 'noto-tc-home-body.woff2', body, 'Noto Sans TC', '100 900')
(ASSETS / 'home-hant-body.css').write_text(body_css, encoding='utf-8', newline='\n')
css = write_face(master, 'noto-tc-home-hero.woff2', critical, 'Noto Sans TC', '100 900')
(ASSETS / 'home-hant.css').write_text(css, encoding='utf-8', newline='\n')
hans_body = Text(hans['main'] + CATALOG['chrome']['zh-hans'] + email_labels['zh-hans']).characters
css = write_face(master, 'noto-sc-home-body.woff2', hans_body, 'Noto Sans TC', '100 900')
css += write_face(ASSETS / 'Roboto-VariableFont_wdth,wght.woff2', 'roboto-hans-hero.woff2', hero_chars(hans), 'C2HansRoboto', '100 900')
hero = hans['main'].split('</section>', 1)[0]
regular = r'<p class="c2-(?:sub|disc)">.*?</p>'
paragraphs = re.findall(regular, hero, flags=re.S)
if len(paragraphs) != 2:
    raise ValueError('Expected the two regular-weight Simplified hero paragraphs')
bold = {**hans, 'main': re.sub(regular, '', hero, flags=re.S)}
for style, weight, points in [('Regular', '400', Text(''.join(paragraphs) + '↓').characters),
                              ('Bold', '700 900', hero_chars(bold))]:
    css += write_face(ASSETS / f'NotoSansTC-{style}-hero-v0.2.3.woff2', f'c2-hans-{style.lower()}.woff2', points, 'C2HansTC', weight)
# Separate family names prevent the unbounded Latin face from fetching again to test for CJK glyphs.
css += '.c2-hero[data-lang="zh-hans"],.c2-hero[data-lang="zh-hans"] .c2-controls button{font-family:C2HansRoboto,C2HansTC,sans-serif}\n'
# The original static hero font lacks the email wording. Use the home body face for those glyphs.
css += '.c2-hero[data-lang="zh-hans"] .c2-call{font-family:C2HansRoboto,C2HansTC,"Noto Sans TC",sans-serif}\n'
css += (ROOT / 'public/v52/hans-hero.css').read_text(encoding='utf-8')
(ASSETS / 'home-hans.css').write_text(css, encoding='utf-8', newline='\n')
