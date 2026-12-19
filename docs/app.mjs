import { DOORS, WAGONS, findSeat, readEntry } from "./seat-map.mjs";

const form = document.querySelector("#lookup");
const seatInput = document.querySelector("#seat");
const wagon = document.querySelector("#wagon");
const choice = document.querySelector("#wagon-choice");
const result = document.querySelector("#result");
const hint = document.querySelector("#entry-hint");
const seatHint = document.querySelector("#seat-hint");
const mapTitle = document.querySelector("#map-title");
const radios = [...form.querySelectorAll('input[name="door"]')];
const labels = [...document.querySelectorAll("[data-door]")];
const seats = new Map();
let selected = null;
const entry = readEntry(window.location.search);
let wagonId = entry.wagon;
let door = entry.door;

for (const w of Object.values(WAGONS)) {
  const option = document.createElement("option");
  option.textContent = w.label;
  option.value = w.id;
  choice.append(option);
}
choice.value = wagonId ?? "";
for (const radio of radios) radio.checked = radio.value === door;

function drawWagon() {
  const layout = WAGONS[wagonId];
  wagon.replaceChildren();
  seats.clear();
  mapTitle.textContent = layout ? "Mapa miejsc · " + layout.label : "Mapa miejsc";
  wagon.style.setProperty("--rows", String(layout?.rows.length ?? 1));
  if (!layout) {
    seatInput.placeholder = "";
    seatHint.textContent = "Wybierz wagon, aby sprawdzić dostępne miejsca.";
    return;
  }
  seatInput.placeholder = "np. " + layout.example;
  seatHint.textContent = layout.id === "7"
    ? "W tym wagonie demo miejsca mają numery od 11 do 50."
    : "Numery od 11 do 83, wyłącznie z końcówką 1, 2 lub 3 (np. 11, 12, 13; 21, 22, 23).";
  for (const [index, row] of layout.rows.entries()) {
    const lane = document.createElement("div");
    lane.className = "row";
    const heading = document.createElement("span");
    heading.className = "row-number";
    heading.textContent = String(index + 1);
    lane.append(heading);
    for (const [column, number] of row.entries()) {
      if (column === 2) {
        const aisle = document.createElement("span");
        aisle.className = "aisle";
        lane.append(aisle);
      }
      const seat = document.createElement("span");
      seat.className = number === null ? "empty-slot" : "seat";
      if (number !== null) {
        seat.textContent = String(number);
        seats.set(number, seat);
      }
      lane.append(seat);
    }
    wagon.append(lane);
  }
}
function drawEntry() {
  for (const label of labels) {
    const active = label.dataset.door === door;
    label.classList.toggle("entry", active);
    label.textContent = DOORS[label.dataset.door] + (active ? " • Start" : "");
  }
}
function resetResult() {
  selected?.classList.remove("target");
  selected = null;
  seatInput.removeAttribute("aria-invalid");
  result.className = "result";
  result.textContent = "";
}
function showResult() {
  resetResult();
  const match = findSeat(seatInput.value, door, wagonId);
  if (match.error) {
    result.classList.add("error");
    if (match.error === "wagon") {
      result.textContent = "Najpierw wybierz wagon.";
      choice.focus();
    } else if (match.error === "door") {
      result.textContent = "Najpierw wybierz drzwi A lub B.";
      radios[0].focus();
    } else {
      result.textContent = "W wagonie " + wagonId + " nie ma takiego miejsca. Sprawdź numer na bilecie.";
      seatInput.setAttribute("aria-invalid", "true");
      seatInput.focus();
    }
    return;
  }
  selected = seats.get(match.number);
  selected.classList.add("target");
  const side = match.direction === "right" ? "w prawo" : "w lewo";
  const travel = match.rowsBefore === 0
    ? "To pierwszy rząd od tego wejścia."
    : "Liczba rzędów do minięcia: " + match.rowsBefore + ".";
  result.textContent = "Wagon " + wagonId + " · miejsce " + match.number + " · rząd " + match.row + " · " +
    (match.window ? "przy oknie" : "przy przejściu") + ". Od drzwi " + match.door +
    " idź korytarzem w głąb wagonu (" + side + " na mapie). " + travel;
  const scroller = document.querySelector(".map-scroll");
  const target = selected.getBoundingClientRect();
  const viewport = scroller.getBoundingClientRect();
  if (target.left < viewport.left || target.right > viewport.right) {
    scroller.scrollLeft += target.left - viewport.left - (viewport.width - target.width) / 2;
  }
}
if (entry.invalid === "wagon") hint.textContent = "Link wskazuje nieznany wagon. Wybierz wagon i drzwi ręcznie.";
else if (entry.invalid === "door") hint.textContent = "Link nie wskazuje poprawnych drzwi. Wybierz wejście ręcznie.";
else if (door) hint.textContent = "Wejście z linku: wagon " + wagonId + ", " + DOORS[door] + ".";
drawWagon();
drawEntry();
form.addEventListener("submit", (event) => {
  event.preventDefault();
  showResult();
});
choice.addEventListener("change", () => {
  resetResult();
  wagonId = Object.hasOwn(WAGONS, choice.value) ? choice.value : null;
  door = null;
  seatInput.value = "";
  for (const radio of radios) radio.checked = false;
  hint.textContent = wagonId ? "Wybierz wejście w wagonie " + wagonId + "." : "Najpierw wybierz wagon.";
  drawWagon();
  drawEntry();
});
for (const radio of radios) {
  radio.addEventListener("change", () => {
    const recalculate = selected !== null;
    door = radio.value;
    hint.textContent = "Wybrane wejście: " + DOORS[door] + ".";
    drawEntry();
    if (recalculate) showResult();
    else resetResult();
  });
}
seatInput.addEventListener("input", resetResult);
