import os
import re
import html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS_SRC = os.path.join(ROOT, 'src', 'documents')
DOCS_OUT = os.path.join(ROOT, 'documents')

PAGES = [
    {
        'txt': 'terms.txt',
        'html': 'terms.html',
        'title': 'Условия оказания услуг',
    },
    {
        'txt': 'offer.txt',
        'html': 'offer.html',
        'title': 'Публичная оферта сервиса ChivasDonate',
    },
]

TEMPLATE = '''<!DOCTYPE html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>{title} — ChivasDonate</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/src/documents/documents.css" />
  </head>
  <body>
    <div class="page">
      <main class="content is-visible">
        <section class="doc-card">
          <header class="doc-header">
            <h1 class="doc-title">{title}</h1>
          </header>
          <div class="doc-body">
{body}
          </div>
          <footer class="doc-footer">
            <p class="copyright">
              <span class="copyright-line">© 2026 TOO «Netgain solutions»</span>
              <span class="copyright-line">БИН 251140035039</span>
            </p>
          </footer>
        </section>
      </main>
    </div>
  </body>
</html>
'''

SECTION_RE = re.compile(r'^\d+\.\s')
LABEL_LINE_RE = re.compile(r'^[А-ЯЁA-Z«][^:]{0,50}:')
DEFINITION_RE = re.compile(r'^[А-ЯЁA-Z«""][^—\n]{0,120} — ')
LIST_ITEM_RE = re.compile(r'^[а-яёa-z].*[;.]?\s*$', re.UNICODE)


def is_section(line: str) -> bool:
    return bool(SECTION_RE.match(line))


def is_definition(line: str) -> bool:
    return bool(DEFINITION_RE.match(line))


def is_list_item(line: str) -> bool:
    if not line or is_section(line):
        return False
    if is_definition(line):
        return False
    return bool(LIST_ITEM_RE.match(line)) and line[0].islower()


def is_continuation(prev: str, curr: str) -> bool:
    if not prev or not curr:
        return False
    if is_section(prev) or is_section(curr):
        return False
    if prev.endswith((';', ':')):
        return False
    if LABEL_LINE_RE.match(prev) or LABEL_LINE_RE.match(curr):
        return False
    if prev.endswith(',') and curr[0].islower():
        return True
    if not prev.endswith(('.', '!', '?')):
        return True
    return False


def merge_soft_wraps(lines: list[str]) -> list[str]:
    merged: list[str] = []

    for raw in lines:
        line = raw.strip()
        if not line:
            merged.append('')
            continue

        if merged and merged[-1] and is_continuation(merged[-1], line):
            merged[-1] = f'{merged[-1]} {line}'
        else:
            merged.append(line)

    return merged


def collect_list_items(lines: list[str], start: int) -> tuple[list[str], int]:
    items: list[str] = []
    i = start

    while i < len(lines):
        line = lines[i]
        if not line or is_section(line):
            break

        if items and not items[-1].endswith((';', '.')) and line[0].islower():
            items[-1] = f'{items[-1]} {line}'
            i += 1
            continue

        if is_list_item(line):
            items.append(line)
            i += 1
            continue

        if items:
            break

        i += 1

    return items, i


def lines_to_html(lines: list[str]) -> str:
    parts: list[str] = []
    i = 0

    while i < len(lines):
        line = lines[i]

        if not line:
            i += 1
            continue

        if is_section(line):
            parts.append(f'            <h2 class="doc-section">{html.escape(line)}</h2>')
            i += 1
            continue

        if line.endswith(':'):
            parts.append(f'            <p class="doc-paragraph">{html.escape(line)}</p>')
            items, next_i = collect_list_items(lines, i + 1)
            if items:
                parts.append('            <ul class="doc-list">')
                for item in items:
                    parts.append(f'              <li>{html.escape(item)}</li>')
                parts.append('            </ul>')
                i = next_i
                continue
            i += 1
            continue

        if is_list_item(line):
            items, next_i = collect_list_items(lines, i)
            parts.append('            <ul class="doc-list">')
            for item in items:
                parts.append(f'              <li>{html.escape(item)}</li>')
            parts.append('            </ul>')
            i = next_i
            continue

        css_class = 'doc-definition' if is_definition(line) else 'doc-paragraph'
        parts.append(f'            <p class="{css_class}">{html.escape(line)}</p>')
        i += 1

    return '\n'.join(parts)


def main():
    os.makedirs(DOCS_OUT, exist_ok=True)

    for page in PAGES:
        txt_path = os.path.join(DOCS_SRC, page['txt'])
        with open(txt_path, encoding='utf-8') as fh:
            raw_lines = [line.rstrip() for line in fh.read().splitlines()]

        # Убираем заголовок документа из тела
        body_lines = raw_lines[:]
        while body_lines:
            first = body_lines[0].strip()
            if not first:
                body_lines = body_lines[1:]
                continue
            if is_section(first):
                break
            title_key = re.sub(r'\s+', '', page['title'].lower())
            first_key = re.sub(r'\s+', '', first.lower())
            if first_key == title_key or first_key in title_key or title_key in first_key:
                body_lines = body_lines[1:]
                continue
            break

        structured = [line.strip() for line in body_lines if line.strip()]
        merged = merge_soft_wraps(structured)
        body = lines_to_html(merged)

        html_content = TEMPLATE.format(
            title=html.escape(page['title']),
            body=body,
        )

        out_path = os.path.join(DOCS_OUT, page['html'])
        with open(out_path, 'w', encoding='utf-8') as fh:
            fh.write(html_content)

        print('Generated', out_path)


if __name__ == '__main__':
    main()
