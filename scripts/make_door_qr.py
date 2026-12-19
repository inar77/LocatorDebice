"""Generate one printable QR SVG per door for a hosted map."""
import argparse
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit


WAGONS = ("7", "8")


def door_url(base_url, door, wagon="7"):
    parts = urlsplit(base_url)
    if parts.scheme not in ("http", "https") or not parts.hostname or parts.username is not None:
        raise ValueError("Podaj pełny adres HTTP(S) opublikowanej mapy.")
    if door not in ("A", "B"):
        raise ValueError("Drzwi muszą mieć oznaczenie A lub B.")
    if wagon not in WAGONS:
        raise ValueError("Wagon demonstracyjny musi mieć numer 7 lub 8.")
    params = [(key, value) for key, value in parse_qsl(parts.query, keep_blank_values=True)
              if key not in {"wagon", "door"}]
    return urlunsplit(parts._replace(query=urlencode([*params, ("wagon", wagon), ("door", door)])))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base_url", help="pełny adres mapy po jej wdrożeniu")
    parser.add_argument("--out", type=Path, default=Path("qr"), help="katalog wyjściowy")
    parser.add_argument("--wagon", choices=(*WAGONS, "all"), default="all",
                        help="numer wagonu lub wszystkie (domyślnie: all)")
    args = parser.parse_args()
    try:
        wagons = WAGONS if args.wagon == "all" else (args.wagon,)
        targets = {(wagon, door): door_url(args.base_url, door, wagon)
                   for wagon in wagons for door in ("A", "B")}
    except ValueError as exc:
        parser.error(str(exc))
    try:
        from reportlab.graphics import renderSVG
        from reportlab.graphics.barcode.qr import QrCodeWidget
        from reportlab.graphics.shapes import Drawing, Rect
        from reportlab.lib.colors import white
    except ImportError:
        parser.error("Zainstaluj zależność: python -m pip install reportlab")

    args.out.mkdir(parents=True, exist_ok=True)
    for (wagon, door), url in targets.items():
        size = 240
        drawing = Drawing(size, size)
        drawing.add(Rect(0, 0, size, size, fillColor=white, strokeColor=None))
        drawing.add(QrCodeWidget(url, barWidth=size, barHeight=size, barBorder=4))
        path = args.out / f"wagon-{wagon}-drzwi-{door}.svg"
        renderSVG.drawToFile(drawing, str(path))
        print(f"{path}: {url}")


if __name__ == "__main__":
    main()
