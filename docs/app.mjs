import { DOORS, WAGONS, findSeat, guideSentence, readEntry } from "./seat-map.mjs";
import { renderWagon } from "./map-view.mjs";

const form = document.querySelector("#lookup");
const seatInput = document.querySelector("#seat");
const wagon = document.querySelector("#wagon");
const choice = document.querySelector("#wagon-choice");
const result = document.querySelector("#result");
const routeLink = document.querySelector("#route-link");
const hint = document.querySelector("#entry-hint");
const seatHint = document.querySelector("#seat-hint");
const mapTitle = document.querySelector("#map-title");
const mapEmpty = document.querySelector("#map-empty");
const mapNote = document.querySelector("#map-note");
const radios = [...form.querySelectorAll('input[name="door"]')];

const entry = readEntry(window.location.search);
let wagonId = entry.wagon;
let door = entry.door;
let currentMatch = null;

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
  mapTitle.textContent = layout ? "Mapa miejsc · " + layout.label : "Mapa miejsc";
  mapEmpty.hidden = Boolean(layout);
  mapNote.hidden = !layout;
  renderWagon(wagon, layout, door, currentMatch);

  seatInput.placeholder = layout ? "np. " + layout.example : "";
  if (!layout) {
    seatHint.textContent = "Wybierz wagon, aby sprawdzić dostępne miejsca.";
  } else if (layout.id === "7") {
    seatHint.textContent = "W tym wagonie demo miejsca mają numery od 11 do 50.";
  } else {
    seatHint.textContent = "Numery od 11 do 83, wyłącznie z końcówką 1, 2 lub 3 (np. 11, 12, 13; 21, 22, 23).";
  }
}

function clearResult() {
  currentMatch = null;
  routeLink.hidden = true;
  seatInput.removeAttribute("aria-invalid");
  result.className = "result";
  result.textContent = "";
}

function showResult() {
  clearResult();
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
  } else {
    currentMatch = match;
    const instruction = document.createElement("p");
    const emphasis = document.createElement("strong");
    emphasis.textContent = guideSentence(match);
    instruction.append(emphasis);
    const context = document.createElement("p");
    context.className = "route-context";
    context.textContent = "Wagon " + wagonId + " · drzwi " + match.door + " · rząd " + match.row;
    result.append(instruction, context);
    routeLink.hidden = false;
  }
  drawWagon();
}

if (entry.invalid === "wagon") hint.textContent = "Link wskazuje nieznany wagon. Wybierz wagon i drzwi ręcznie.";
else if (entry.invalid === "door") hint.textContent = "Link nie wskazuje poprawnych drzwi. Wybierz wejście ręcznie.";
else if (door) hint.textContent = "Wejście z linku: wagon " + wagonId + " · drzwi " + door + ".";

drawWagon();
form.addEventListener("submit", (event) => {
  event.preventDefault();
  showResult();
});
choice.addEventListener("change", () => {
  wagonId = Object.hasOwn(WAGONS, choice.value) ? choice.value : null;
  door = null;
  seatInput.value = "";
  for (const radio of radios) radio.checked = false;
  hint.textContent = wagonId ? "Wybierz wejście w wagonie " + wagonId + "." : "Najpierw wybierz wagon.";
  clearResult();
  drawWagon();
});
for (const radio of radios) {
  radio.addEventListener("change", () => {
    door = radio.value;
    hint.textContent = "Wybrane wejście: " + DOORS[door] + ".";
    if (currentMatch) showResult();
    else {
      clearResult();
      drawWagon();
    }
  });
}
seatInput.addEventListener("input", () => {
  const hadRoute = Boolean(currentMatch);
  clearResult();
  if (hadRoute) drawWagon();
});
