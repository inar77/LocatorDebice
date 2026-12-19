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
const mapStage = document.querySelector("#map-stage");
const wagonTag = document.querySelector("#context-wagon");
const doorTag = document.querySelector("#context-door");
const linkTag = document.querySelector("#context-link");
const radios = [...form.querySelectorAll('input[name="door"]')];

const entry = readEntry(window.location.search);
let wagonId = entry.wagon;
let door = entry.door;
let currentMatch = null;
let fromLink = Boolean(entry.door);

for (const w of Object.values(WAGONS)) {
  const option = document.createElement("option");
  option.textContent = w.label.replace("układ ", "");
  option.value = w.id;
  choice.append(option);
}
choice.value = wagonId ?? "";
for (const radio of radios) radio.checked = radio.value === door;

function drawWagon() {
  const layout = WAGONS[wagonId];
  mapTitle.textContent = layout ? "Mapa miejsc · " + layout.label : "Mapa miejsc";
  mapEmpty.hidden = Boolean(layout);
  mapStage.hidden = !layout;
  mapNote.hidden = !layout;
  wagonTag.hidden = !layout;
  wagonTag.textContent = layout ? "Wagon " + wagonId : "";
  doorTag.hidden = !door;
  doorTag.textContent = door ? DOORS[door] : "";
  linkTag.hidden = !fromLink;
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

function makeText(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function guideCard(match) {
  const summary = document.createElement("div");
  summary.className = "route-summary";
  summary.setAttribute("aria-hidden", "true");
  if (match.rowsBefore) {
    const distance = document.createElement("div");
    distance.className = "route-metric";
    const noun = match.rowsBefore === 1 ? "rząd" : match.rowsBefore < 5 ? "rzędy" : "rzędów";
    distance.append(
      makeText("strong", "route-number", String(match.rowsBefore)),
      makeText("span", "route-unit", noun + " do minięcia")
    );
    summary.append(distance);
  } else {
    summary.append(makeText("strong", "route-first", "Pierwszy rząd"));
  }
  const seatTag = makeText("div", "route-seat", "Miejsce");
  seatTag.append(makeText("strong", "", String(match.number)));
  summary.append(seatTag);

  const kicker = makeText("p", "route-kicker", "TRASA DO MIEJSCA");
  kicker.setAttribute("aria-hidden", "true");
  result.classList.add("is-route");
  result.append(kicker, summary,
    makeText("p", "route-instruction", guideSentence(match)),
    makeText("p", "route-context", "Wagon " + wagonId + " · drzwi " + match.door + " · rząd " + match.row)
  );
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
    guideCard(match);
    routeLink.hidden = false;
  }
  drawWagon();
}

if (entry.invalid === "wagon") hint.textContent = "Link wskazuje nieznany wagon. Wybierz wagon i drzwi ręcznie.";
else if (entry.invalid === "door") hint.textContent = "Link nie wskazuje poprawnych drzwi. Wybierz wejście ręcznie.";
else if (door) hint.hidden = true;

drawWagon();
form.addEventListener("submit", (event) => {
  event.preventDefault();
  showResult();
});
choice.addEventListener("change", () => {
  wagonId = Object.hasOwn(WAGONS, choice.value) ? choice.value : null;
  door = null;
  fromLink = false;
  hint.hidden = false;
  seatInput.value = "";
  for (const radio of radios) radio.checked = false;
  hint.textContent = wagonId ? "Wybierz wejście w wagonie " + wagonId + "." : "Najpierw wybierz wagon.";
  clearResult();
  drawWagon();
});
for (const radio of radios) {
  radio.addEventListener("change", () => {
    door = radio.value;
    fromLink = false;
    hint.hidden = true;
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
