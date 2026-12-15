#!/usr/bin/env python3
"""<src>/index.html が参照する CSS / JS を埋め込み、単一の HTML にバンドルする。

    python scripts/build.py                          # references/ -> ./dist/slides.html
    python scripts/build.py my-deck                  # my-deck/ をバンドル
    python scripts/build.py my-deck -o talk.html     # 出力先を指定

<src> を省略すると、このスクリプトの隣の references/ (テンプレート) を使う。
出力先の既定はカレントディレクトリの dist/slides.html。

対象: <link rel="stylesheet" href="*.css"> と <script src="*.js"></script>、<img src="画像">
(http(s):// などの外部 URL はそのまま残す)

CSS 内の url(...) の相対パス (フォント・画像) は、その CSS からの相対で読み、
data: URI にして埋め込む。 (コメント内の url(...) は無視)
"""
import argparse
import base64
import re
from pathlib import Path

DEFAULT_SRC = Path(__file__).resolve().parent.parent / "references"
DEFAULT_OUT = Path("dist") / "slides.html"

LINK_RE = re.compile(r'<link\b[^>]*?\bhref="([^"]+\.css)"[^>]*>', re.I)
SCRIPT_RE = re.compile(r'<script\b[^>]*?\bsrc="([^"]+\.js)"[^>]*>\s*</script>', re.I)
# HTML のコメント / <script> / <style>、または <img src>。前 3 つを先に拾って、中の <img> を処理対象から外す
IMG_RE = re.compile(
    r'<!--.*?-->|<(script|style)\b.*?</\1\s*>|(<img\b[^>]*?\ssrc=")([^"]+)(")', re.I | re.S)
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
    ".avif": "image/avif",
}


def local_path(ref: str, base: Path) -> Path | None:
    """相対パスなら base からのファイルパスを返す。外部 URL (data: 含む) なら None。"""
    if EXTERNAL_RE.match(ref):
        return None
    path = base / ref
    if not path.is_file():
        raise SystemExit(f"not found: {path}")
    return path


def data_uri(ref: str, base: Path) -> str | None:
    """相対パスのフォント・画像を data: URI にする。外部 URL (data: 含む) なら None。"""
    path = local_path(ref.split("?")[0].split("#")[0], base)
    if path is None:
        return None
    mime = MIME.get(path.suffix.lower())
    if mime is None:
        raise SystemExit(f"unsupported file type: {path}")
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{data}"


def inline_urls(css: str, base: Path) -> str:
    """CSS 内の url(相対パス) を data: URI に置き換える。base は CSS ファイルのあるディレクトリ。"""

    def repl(m: re.Match) -> str:
        if m.group(2) is None:  # コメント
            return m.group(0)
        ref = m.group(2).strip()
        if ref.startswith("#"):  # url(#filter) などの断片参照
            return m.group(0)
        uri = data_uri(ref, base)
        return m.group(0) if uri is None else f'url("{uri}")'

    return CSS_URL_RE.sub(repl, css)


def inline_css(m: re.Match, src: Path) -> str:
    path = local_path(m.group(1), src)
    if path is None:
        return m.group(0)
    text = inline_urls(path.read_text(encoding="utf-8"), path.parent)
    return f"<style>\n{text.replace('</style', '<\\/style')}</style>"


def inline_img(m: re.Match, src: Path) -> str:
    if m.group(3) is None:  # コメント / <script> / <style>
        return m.group(0)
    uri = data_uri(m.group(3).strip(), src)
    return m.group(0) if uri is None else f"{m.group(2)}{uri}{m.group(4)}"


def inline_js(m: re.Match, src: Path) -> str:
    path = local_path(m.group(1), src)
    if path is None:
        return m.group(0)
    text = path.read_text(encoding="utf-8")
    return f"<script>\n{text.replace('</script', '<\\/script')}</script>"


def build(src: Path) -> str:
    index = src / "index.html"
    if not index.is_file():
        raise SystemExit(f"not found: {index}")
    html = index.read_text(encoding="utf-8")
    html = IMG_RE.sub(lambda m: inline_img(m, src), html)
    html = LINK_RE.sub(lambda m: inline_css(m, src), html)
    html = SCRIPT_RE.sub(lambda m: inline_js(m, src), html)
    return html


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("src", nargs="?", type=Path, default=DEFAULT_SRC,
                        help="index.html のあるディレクトリ (既定: references/)")
    parser.add_argument("-o", "--output", type=Path, default=DEFAULT_OUT,
                        help="出力先 (既定: ./dist/slides.html)")
    args = parser.parse_args()

    out = args.output
    html = build(args.src)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print(f"built: {out} ({out.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
