#!/usr/bin/env python3
"""src/index.html が参照する CSS / JS を埋め込み、単一の HTML にバンドルする。

    python build.py                # -> dist/slides.html
    python build.py -o talk.html   # 出力先を指定

対象: <link rel="stylesheet" href="*.css"> と <script src="*.js"></script>
(http(s):// などの外部 URL はそのまま残す)

CSS 内の url(...) の相対パス (フォント・画像) は、その CSS からの相対で読み、
data: URI にして埋め込む。 (コメント内の url(...) は無視)
"""
import argparse
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

LINK_RE = re.compile(r'<link\b[^>]*?\bhref="([^"]+\.css)"[^>]*>', re.I)
SCRIPT_RE = re.compile(r'<script\b[^>]*?\bsrc="([^"]+\.js)"[^>]*>\s*</script>', re.I)
# CSS のコメント、または url(...)。コメントを先に拾って、中の url(...) を処理対象から外す
CSS_URL_RE = re.compile(r'/\*.*?\*/|url\(\s*(["\']?)([^)"\']+?)\1\s*\)', re.S)
EXTERNAL_RE = re.compile(r"^(?:[a-z][a-z0-9+.-]*:)?//|^[a-z][a-z0-9+.-]*:", re.I)

MIME = {
    ".woff2": "font/woff2",
    ".woff": "font/woff",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
}


def local_path(ref: str, base: Path) -> Path | None:
    """相対パスなら base からのファイルパスを返す。外部 URL (data: 含む) なら None。"""
    if EXTERNAL_RE.match(ref):
        return None
    path = base / ref
    if not path.is_file():
        raise SystemExit(f"not found: {path}")
    return path


def inline_urls(css: str, base: Path) -> str:
    """CSS 内の url(相対パス) を data: URI に置き換える。base は CSS ファイルのあるディレクトリ。"""

    def repl(m: re.Match) -> str:
        if m.group(2) is None:  # コメント
            return m.group(0)
        ref = m.group(2).strip()
        if ref.startswith("#"):  # url(#filter) などの断片参照
            return m.group(0)
        path = local_path(ref.split("?")[0].split("#")[0], base)
        if path is None:
            return m.group(0)
        mime = MIME.get(path.suffix.lower())
        if mime is None:
            raise SystemExit(f"unsupported file type in url(): {path}")
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        return f'url("data:{mime};base64,{data}")'

    return CSS_URL_RE.sub(repl, css)


def inline_css(m: re.Match) -> str:
    path = local_path(m.group(1), SRC)
    if path is None:
        return m.group(0)
    text = inline_urls(path.read_text(encoding="utf-8"), path.parent)
    return f"<style>\n{text.replace('</style', '<\\/style')}</style>"


def inline_js(m: re.Match) -> str:
    path = local_path(m.group(1), SRC)
    if path is None:
        return m.group(0)
    text = path.read_text(encoding="utf-8")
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
