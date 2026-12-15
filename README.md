# Rosa

Punkt rosy i ryzyko skroplin na szybie. Wpisujesz temperaturę powietrza, wilgotność i temperaturę szkła. Aplikacja mówi, czy para osiądzie na oknie, jaki jest zapas w stopniach i do ilu procent trzeba zejść z wilgotnością.

Liczy lokalnie w przeglądarce. Zapisane pomiary zostają w `localStorage` i nie opuszczają urządzenia.

## Jak używać

1. Zmierz temperaturę w pokoju i wilgotność (higrometr).
2. Zmierz szybę od strony pokoju albo oszacuj, o ile jest chłodniejsza.
3. Odczytaj punkt rosy, zapas szyby i podpowiedź, co zrobić.
4. Możesz zapisać pomiar pod nazwą miejsca i wrócić do niego później.

Przykładowe zestawy: salon zimą, sypialnia, łazienka po prysznicu, kuchnia przy gotowaniu.

## Działanie

- **Sucho** — szyba jest co najmniej 4°C cieplejsza od punktu rosy.
- **Mały zapas** — różnica od 2 do 4°C.
- **Na granicy** — mniej niż 2°C zapasu.
- **Skropliny** — szyba jest na punkcie rosy albo poniżej.

Dodatkowo: wilgotność bezwzględna (g/m³), wilgotność przy samej szybie i stan po obniżeniu RH o 10 punktów procentowych.

## API

Brak. Wzór Magnusa (współczynniki 17,625 i 243,04) jest liczony w przeglądarce. Aplikacja działa offline.

## Wersja live

<https://piolunson.github.io/2026-12-15-rosa/>

## Licencja

MIT
