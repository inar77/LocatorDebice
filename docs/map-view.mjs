const NS = "http://www.w3.org/2000/svg";
const WIDTH = 320;
const AISLE_X = WIDTH / 2;
const DOOR_A_Y = 18;
const FIRST_ROW_Y = 66;
const ROW_PITCH = 36;
const SEAT_X = [67, 117, 203, 253];
const SEAT_WIDTH = 44;
const SEAT_HEIGHT = 26;

function rowY(number) {
  return FIRST_ROW_Y + (number - 1) * ROW_PITCH;
}
function doorY(door, rowCount) {
  return door === "A" ? DOOR_A_Y : rowY(rowCount) + 48;
}

export function routePath(match, rowCount) {
  const targetY = rowY(match.row);
  // Bend in the gap before the target row, never across neighboring seats.
  const turnY = targetY + (match.door === "A" ? -16 : 16);
  return "M " + AISLE_X + " " + doorY(match.door, rowCount) +
    " V " + turnY + " H " + SEAT_X[match.column] + " V " + targetY;
}

function shape(name, attributes = {}, text = "") {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text) node.textContent = text;
  return node;
}

function marker(door, y, active, demo) {
  const width = active ? 182 : 100;
  const group = shape("g", { class: active ? "map-door active" : "map-door", "data-door": door });
  group.append(
    shape("rect", { x: AISLE_X - width / 2, y: y - 14, width, height: 28, rx: 14 }),
    shape("text", { x: AISLE_X, y, "dominant-baseline": "central" },
      active ? (demo ? "Początek przykładu" : "Twoje wejście") : "Inne wejście")
  );
  return group;
}

export function renderWagon(svg, wagon, door, match = null, demo = false) {
  svg.replaceChildren();
  svg.toggleAttribute("hidden", !wagon);
  if (!wagon) return;

  const count = wagon.rows.length;
  const bottom = doorY("B", count);
  const height = bottom + 18;
  svg.setAttribute("viewBox", "0 0 " + WIDTH + " " + height);
  svg.setAttribute("width", WIDTH);
  svg.setAttribute("height", height);
  const description = match
    ? (demo ? "Przykładowa trasa" : "Trasa od wybranego wejścia") + " do miejsca " + match.number + " w rzędzie " + match.row + "."
    : door
      ? "Wyszukaj miejsce, aby wyznaczyć trasę od wybranego wejścia."
      : "Nie wybrano wejścia.";
  svg.append(
    shape("title", { id: "wagon-title" }, "Mapa miejsc: " + wagon.label),
    shape("desc", { id: "wagon-description" }, description),
    shape("rect", { class: "wagon-shell", x: 14, y: 29, width: 292, height: bottom - 58, rx: 15 }),
    shape("path", { class: "wagon-spine", d: "M " + AISLE_X + " " + (DOOR_A_Y + 18) + " V " + (bottom - 18) }),
    shape("path", { class: "wagon-aisle", d: "M " + AISLE_X + " " + DOOR_A_Y + " V " + bottom })
  );

  if (match) {
    const path = routePath(match, count);
    const delta = door === "A" ? 1 : -1;
    const arrowY = doorY(door, count) + delta * 23;
    const chevron = "M 156 " + (arrowY - delta * 2) + " L 160 " + (arrowY + delta * 2) +
      " L 164 " + (arrowY - delta * 2);
    svg.append(
      shape("path", { class: "wagon-route-halo", d: path }),
      shape("path", { class: "wagon-route", d: path, "data-route": door }),
      shape("circle", { class: "wagon-arrow-ring", cx: AISLE_X, cy: arrowY, r: 8 }),
      shape("path", { class: "wagon-arrow", d: chevron })
    );
  }

  for (const [i, row] of wagon.rows.entries()) {
    const y = rowY(i + 1);
    svg.append(shape("text", {
      class: match?.row === i + 1 ? "map-row-num target-row" : "map-row-num",
      x: 28, y, "dominant-baseline": "central"
    }, String(i + 1)));
    for (const [column, seat] of row.entries()) {
      if (seat === null) continue;
      const x = SEAT_X[column];
      const target = match?.number === seat;
      const group = shape("g", { class: target ? "map-seat target" : "map-seat", "data-seat": seat });
      group.append(
        shape("rect", { x: x - SEAT_WIDTH / 2, y: y - SEAT_HEIGHT / 2, width: SEAT_WIDTH, height: SEAT_HEIGHT, rx: 6 }),
        shape("text", { x, y, "dominant-baseline": "central" }, String(seat))
      );
      svg.append(group);
    }
  }
  svg.append(marker("A", DOOR_A_Y, door === "A", demo), marker("B", bottom, door === "B", demo));
}
