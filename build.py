#!/usr/bin/env python3
"""src/index.html が参照する CSS / JS を埋め込み、単一の HTML にバンドルする。

    python build.py                # -> dist/slides.html
    python build.py -o talk.html   # 出力先を指定

対象: <link rel="stylesheet" href="*.css"> と <script src="*.js"></script>
(http(s):// などの外部 URL はそのまま残す)
"""
import argparse
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

LINK_RE = re.compile(r'<link\b[^>]*?\bhref="([^"]+\.css)"[^>]*>', re.I)
SCRIPT_RE = re.compile(r'<script\b[^>]*?\bsrc="([^"]+\.js)"[^>]*>\s*</script>', re.I)


def read_local(ref: str) -> str | None:
    """相対パスなら src/ 配下のファイルを読む。外部 URL なら None。"""
    if re.match(r"^(?:[a-z][a-z0-9+.-]*:)?//|^[a-z][a-z0-9+.-]*:", ref, re.I):
        return None
    path = SRC / ref
    if not path.is_file():
        raise SystemExit(f"not found: {path}")
    return path.read_text(encoding="utf-8")


def inline_css(m: re.Match) -> str:
    text = read_local(m.group(1))
    if text is None:
        return m.group(0)
    return f"<style>\n{text.replace('</style', '<\\/style')}</style>"


def inline_js(m: re.Match) -> str:
    text = read_local(m.group(1))
    if text is None:
        return m.group(0)
    return f"<script>\n{text.replace('</script', '<\\/script')}</script>"


def build() -> str:
    html = (SRC / "index.html").read_text(encoding="utf-8")
    html = LINK_RE.sub(inline_css, html)
    html = SCRIPT_RE.sub(inline_js, html)
    return html


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("-o", "--output", type=Path, default=ROOT / "dist" / "slides.html")
    args = parser.parse_args()

    out = args.output
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(build(), encoding="utf-8")
    print(f"built: {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
