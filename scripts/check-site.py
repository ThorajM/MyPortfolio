#!/usr/bin/env python3
"""Check local references without starting a server or installing packages."""

import re
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
PAGE = ROOT / 'index.html'


class PageLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = Counter()
        self.links = set()

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if not value:
                continue
            if name == 'id':
                self.ids[value] += 1
            elif name in ('src', 'href', 'poster'):
                self.links.add(value)
            elif name in ('srcset', 'imagesrcset') and not value.startswith('data:'):
                for item in value.split(','):
                    if item.strip():
                        self.links.add(item.split()[0])
            elif name in ('for', 'aria-controls', 'aria-describedby', 'aria-labelledby'):
                self.links.update('#' + ref for ref in value.split())
            elif value.startswith('url(#'):
                self.links.add(value[4:-1])


def main():
    page = PageLinks()
    page.feed(PAGE.read_text(encoding='utf-8'))
    page.close()
    errors = [f'index.html has duplicate ID #{key}' for key, count in page.ids.items() if count > 1]
    links = {PAGE: page.links}
    for doc in [ROOT / 'README.md', ROOT / 'AGENTS.md', *(ROOT / 'docs').rglob('*.md')]:
        links[doc] = set(re.findall(r'\[[^\]]*\]\(([^)\s]+)\)', doc.read_text(encoding='utf-8')))
    for css in (ROOT / 'src').rglob('*.css'):
        links[css] = set(re.findall(r'''url\(\s*['"]?([^'")\s]+)''', css.read_text(encoding='utf-8')))

    files = set()
    for source, refs in links.items():
        for ref in sorted(refs):
            url = urlsplit(ref)
            if url.scheme or url.netloc:
                continue
            path = unquote(url.path)
            base = ROOT if path.startswith('/') else source.parent
            target = (base / path.lstrip('/')).resolve() if path else source
            if path:
                files.add(target)
                if not target.is_relative_to(ROOT) or not target.is_file():
                    errors.append(f'{source.relative_to(ROOT)} points to missing file {ref}')
            if url.fragment and (target == PAGE or (not path and source.suffix == '.css')):
                if unquote(url.fragment) not in page.ids:
                    errors.append(f'{source.relative_to(ROOT)} points to missing ID {ref}')

    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'Checked {len(files)} local files and {len(page.ids)} HTML IDs.')


if __name__ == '__main__':
    main()
