"""Check shipped UI glyph coverage, or rebuild from the OFL Zen Kaku Gothic New TTFs."""
import argparse
import hashlib
import html
from pathlib import Path
import re
from fontTools import subset
from fontTools.ttLib import TTFont

docs = Path(__file__).resolve().parents[1] / 'docs'
weights = {
    'Bold': '0081cedabc4921982fcd061f845a005664ac7fb642af2dd34b4007bc63ccd235',
    'Black': '795819a979184981842994d8f4eb9e14ce443d687bd5e731d6ca67ded8f92261',
}

def characters():
    # Include interpolated strings and seldom-seen errors, not just the login page.
    chars = set(range(32, 127))
    for path in docs.rglob('*'):
        if path.suffix not in ('.html','.css','.js','.svg') or set(path.parts) & {'lib','review'}:
            continue
        text = html.unescape(path.read_text(encoding='utf-8'))
        text = re.sub(r'\\u([a-fA-F0-9]{4})',lambda m:chr(int(m[1],16)),text)
        if path.suffix in ('.html','.css'):
            text = re.sub(r'\\(e1[0-9a-f]{2})',lambda m:chr(int(m[1],16)),text,flags=re.I)
        chars.update(ord(c) for c in text if c.isprintable() or ord(c)>=128)
    return chars - {0xfeff,0x200b}

def build(path, points, out):
    font = TTFont(path, recalcTimestamp=False)
    options = subset.Options()
    options.recalc_timestamp = False
    sub = subset.Subsetter(options=options)
    sub.populate(unicodes=points)
    sub.subset(font)
    font.flavor = 'woff'
    font.save(out)

def extended_ranges(ui):
    # Make FontFaceSet.load skip the optional CJK downloads for built-in labels.
    limits = sorted({127, 0x10000} | {c for c in ui if 127<c<0x10000})
    return ','.join(f'U+{a+1:X}-{b-1:X}' if b-a>2 else f'U+{a+1:X}'
                    for a,b in zip(limits,limits[1:]) if b-a>1)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--build',type=Path,metavar='TTF_DIRECTORY')
    args = parser.parse_args()
    required = characters()
    icons = set(TTFont(docs/'lib/orbit.woff').getBestCmap())
    required -= icons
    css = docs/'fonts.css'
    text = css.read_text()
    updated = re.sub(r'(-extra[.]woff[^}]*?;)(?:unicode-range:[^}]+;)?}',
                     lambda m:m[1]+'unicode-range:'+extended_ranges(required | icons)+';}', text)
    if args.build:
        css.write_text(updated)
    elif text != updated:
        raise SystemExit('Rebuild the extended character ranges with --build')
    for weight, digest in weights.items():
        primary = docs/f'lib/zen-{weight}.woff'
        extra = docs/f'lib/zen-{weight}-extra.woff'
        if args.build:
            source = args.build/f'ZenKakuGothicNew-{weight}.ttf'
            if hashlib.sha256(source.read_bytes()).hexdigest()!=digest:
                raise SystemExit(f'Unexpected font version: {source}')
            available = set(TTFont(source).getBestCmap())
            build(source, required, primary)
            build(source, available-required, extra)
        ui = set(TTFont(primary).getBestCmap())
        fallback = set(TTFont(extra).getBestCmap())
        missing = required-ui
        if missing:
            raise SystemExit(f'{weight} missing '+''.join(map(chr, sorted(missing))))
        if ui & fallback or len(ui | fallback)!=7737:
            raise SystemExit(f'{weight}: invalid split')
        print(weight, len(ui), 'UI glyphs,', len(fallback), 'additional glyphs')

if __name__ == '__main__':
    main()
