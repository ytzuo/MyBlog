"""Pin or install the CrazyMage Web release. Requires Python 3.9+ and gh for releases."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import stat
import subprocess
import tempfile
from urllib.parse import unquote, urljoin, urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
PIN = ROOT / "src/mage-release.json"
REPO = "ytzuo/CrazyMage"
ASSET = "unstable-mage-web.zip"
PAGES = {"index.html", "bestiary.html", "upgrades.html", "relics.html"}
PREFIX = "/games/mage/"


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.has_module = False

    def handle_starttag(self, tag, attrs):
        props = dict(attrs)
        if tag == "script" and props.get("type") == "module" and props.get("src"):
            self.has_module = True
        for key in ("href", "src"):
            if props.get(key):
                self.refs.append(props[key])


def inspect_site(folder):
    for name in PAGES:
        links = Links()
        links.feed((folder / name).read_text(encoding="utf-8"))
        if not links.has_module:
            raise ValueError(f"Missing JS entry on {name}")
        for ref in links.refs:
            if urlsplit(ref).scheme or ref.startswith("//"):
                continue
            path = unquote(urlsplit(urljoin(PREFIX + name, ref)).path)
            if not path.startswith(PREFIX) or ".." in path.split("/") or not (folder / path[len(PREFIX):]).is_file():
                raise ValueError(f"Broken or non-local link on {name}: {ref}")


def unpack(source, folder):
    with ZipFile(source) as archive:
        entries = archive.infolist()
        if len(entries) > 3000 or sum(e.file_size for e in entries) > 128 * 1024**2:
            raise ValueError("Oversized Mage archive")
        seen = set()
        for entry in entries:
            name = entry.filename
            parts = name.split("/")
            if (name not in PAGES | {"cover.webp"} and not name.startswith("assets/")) or (
                any(part in ("", ".", "..") for part in parts) or "\\" in name
                or name.casefold() in seen or not entry.file_size
                or stat.S_ISLNK(entry.external_attr >> 16)
            ):
                raise ValueError(f"Unexpected archive member: {name}")
            seen.add(name.casefold())
            target = folder / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(entry) as stream, target.open("xb") as out:
                shutil.copyfileobj(stream, out)
    if not PAGES | {"cover.webp"} <= set(archive.namelist()):
        raise ValueError("Incomplete Mage archive")
    inspect_site(folder)


def download(tag, work):
    if not isinstance(tag, str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9._+-]{0,100}", tag):
        raise ValueError("Invalid release tag")
    subprocess.run(["gh", "release", "download", tag, "--repo", REPO,
                    "--pattern", ASSET, "--dir", str(work)], check=True)
    return work / ASSET


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("pin").add_argument("tag")
    commands.add_parser("install").add_argument("--local", type=Path)
    args = parser.parse_args()
    pinning = args.command == "pin"
    tag, expected = None, None
    if pinning:
        tag = args.tag
    elif not args.local:
        config = json.loads(PIN.read_text())
        tag, expected = config["tag"], config["sha256"]
        if tag is None and expected is None:
            print("No Mage release selected. Gallery only.")
            return
        if not tag or not isinstance(expected, str) or not re.fullmatch("[a-f0-9]{64}", expected):
            raise ValueError("Invalid Mage release pin")
    parent = ROOT / "dist/games"
    if not pinning and not (parent / "index.html").is_file():
        raise SystemExit("Build MyBlog with its /games/ page first.")
    with tempfile.TemporaryDirectory(dir=None if pinning else parent) as temp:
        work = Path(temp)
        source = download(tag, work) if tag else args.local
        if source.stat().st_size > 128 * 1024**2:
            raise ValueError("Oversized Mage archive")
        digest = hashlib.sha256(source.read_bytes()).hexdigest()
        if expected and digest != expected:
            raise ValueError(f"SHA-256 mismatch for {tag}")
        unpack(source, work / "site")
        if pinning:
            PIN.write_text(json.dumps({"tag": tag, "sha256": digest}, indent=2) + "\n")
            print(f"Pinned {REPO} {tag} {digest}")
        else:
            dest = parent / "mage"
            if dest.exists():
                raise SystemExit("Destination occupied. Rebuild MyBlog before installing Mage.")
            (work / "site").rename(dest)
            print(f"Installed {tag or 'local build'} at {dest}")


if __name__ == "__main__":
    main()
