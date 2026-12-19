# LocatorDevice

Prototyp pomagający znaleźć miejsce w wagonie. Pierwsza wersja webowa działa bez Bluetooth, GPS i backendu. Kod QR przy wejściu otwiera tę samą mapę, ale wskazuje drzwi A lub B.

## Uruchomienie lokalne

W katalogu repozytorium uruchom:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Otwórz [wejście A](http://127.0.0.1:8000/?door=A) lub [wejście B](http://127.0.0.1:8000/?door=B) i wpisz np. **28**. Można też wejść bez parametru i samodzielnie wybrać drzwi. Numer miejsca nie jest wysyłany na serwer.

Mapa jest fikcyjna: jeden wagon, 10 rzędów, 40 miejsc w układzie 2+2 (numery 11–50). Kierunek na ekranie zależy od drzwi, a liczba rzędów do minięcia jest liczona od wybranego wejścia. To nie jest mapa prawdziwego wagonu ani instrukcja dla pasażerów.

## Kody QR

Opublikuj katalog `docs/` na dowolnym hostingu statycznym. Dopiero wtedy wygeneruj kody z **rzeczywistym** adresem demo, dostępnym z telefonu:

```sh
python -m pip install reportlab
python scripts/make_door_qr.py 'https://twoja-domena.example/mapa/' --out qr
```

Skrypt tworzy `drzwi-A.svg` i `drzwi-B.svg`. Przed wydrukiem zeskanuj oba i sprawdź, czy aplikacja wskazuje właściwe wejście. Adres `127.0.0.1` działa tylko na komputerze uruchamiającym serwer, więc nie nadaje się do kodów skanowanych telefonem.

## Testy i wcześniejszy prototyp

```sh
node --test tests/seat-map.test.mjs
```

Wcześniejszy eksperyment C++ (`SeatLocatorDevice.hpp`, `scr/map.cc`) pozostał bez zmian i nie jest wymagany przez demo webowe.
