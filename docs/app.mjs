import { DOORS, ROWS, findSeat, readDoor } from "./seat-map.mjs";

const form = document.querySelector("#lookup");
const seatInput = document.querySelector("#seat");
const wagon = document.querySelector("#wagon");
const result = document.querySelector("#result");
const hint = document.querySelector("#entry-hint");
const radios = [...form.querySelectorAll('input[name="door"]')];
const labels = [...document.querySelectorAll("[data-door]")];
const seats = new Map();
let selected = null;

for (const [index, row] of ROWS.entries()) {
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
    seat.className = "seat";
    seat.textContent = String(number);
    seats.set(number, seat);
    lane.append(seat);
  }
  wagon.append(lane);
}

let door = readDoor(window.location.search);
for (const radio of radios) radio.checked = radio.value === door;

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
  const match = findSeat(seatInput.value, door);
  if (match.error) {
    result.classList.add("error");
    if (match.error === "door") {
      result.textContent = "Najpierw wybierz drzwi A lub B.";
      radios[0].focus();
    } else {
      result.textContent = "Nie ma takiego miejsca. Wpisz numer od 11 do 50.";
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
  result.textContent = "Miejsce " + match.number + " · rząd " + match.row + " · " +
    (match.window ? "przy oknie" : "przy przejściu") + ". Od drzwi " + match.door +
    " idź korytarzem w głąb wagonu (" + side + " na mapie). " + travel;
  const scroller = document.querySelector(".map-scroll");
  const target = selected.getBoundingClientRect();
  const viewport = scroller.getBoundingClientRect();
  if (target.left < viewport.left || target.right > viewport.right) {
    scroller.scrollLeft += target.left - viewport.left - (viewport.width - target.width) / 2;
  }
}

if (door) hint.textContent = "Wejście z linku: " + DOORS[door] + ". W razie potrzeby możesz je zmienić.";
else if (new URLSearchParams(location.search).has("door"))
  hint.textContent = "Link nie wskazuje poprawnych drzwi. Wybierz wejście ręcznie.";
drawEntry();
form.addEventListener("submit", (event) => {
  event.preventDefault();
  showResult();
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
