# LocatorDevice

Prototyp pomagający znaleźć miejsce w wagonie. Pierwsza wersja webowa działa bez Bluetooth, GPS i backendu. Kod QR przy wejściu otwiera tę samą mapę, ale wskazuje konkretny wagon i drzwi A lub B.

## Uruchomienie lokalne

W katalogu repozytorium uruchom:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Otwórz [wagon 7 od drzwi A](http://127.0.0.1:8000/?wagon=7&door=A) z miejscem **28** lub [wagon 8 od drzwi B](http://127.0.0.1:8000/?wagon=8&door=B) z miejscem **53**. Pełny link pokazuje wagon wskazany przez kod przy wejściu. Pasażer porównuje go z biletem i wpisuje tylko numer miejsca. Bez linku aplikacja nie zgaduje startu: pomaga znaleźć numer wagonu i oznaczenie przy drzwiach. Można sprawdzić rząd i miejsce po wpisaniu wagonu, bez trasy. Osoba, która zna również oznaczenie wejścia, może je potwierdzić ręcznie. Starszy link z samym `door` pokazuje wyłącznie przykład dla wagonu 7. Numer miejsca nie jest wysyłany na serwer.

Wagony są fikcyjne: wagon 7 ma 10 rzędów w układzie 2+2, a wagon 8 ma 8 rzędów w układzie 1+2 z nieciągłą numeracją. Kierunek na ekranie zależy od drzwi, a liczba rzędów do minięcia jest liczona od wybranego wejścia. To nie jest mapa prawdziwego wagonu ani instrukcja dla pasażerów.

## Kody QR

Opublikuj katalog `docs/` na dowolnym hostingu statycznym. Dopiero wtedy wygeneruj kody z **rzeczywistym** adresem demo, dostępnym z telefonu:

```sh
python -m pip install reportlab
python scripts/make_door_qr.py 'https://twoja-domena.example/mapa/' --out qr
```

Skrypt tworzy cztery pliki SVG, np. `wagon-8-drzwi-B.svg`. Dodaj `--wagon 8`, aby wygenerować tylko parę dla wagonu 8. Przed wydrukiem zeskanuj każdy kod i sprawdź wagon oraz drzwi. Adres `127.0.0.1` działa tylko na komputerze uruchamiającym serwer, więc nie nadaje się do kodów skanowanych telefonem.

## Testy i wcześniejszy prototyp

```sh
node --test tests/seat-map.test.mjs
```

Wcześniejszy eksperyment C++ (`SeatLocatorDevice.hpp`, `scr/map.cc`) pozostał bez zmian i nie jest wymagany przez demo webowe.
