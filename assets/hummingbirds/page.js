const element = id => document.getElementById(id);
const [species, season, county] = ["species", "season", "county"].map(element);
const records = typeof hummingbirdRecords === "undefined" ? [] : hummingbirdRecords;
const counties = typeof hummingbirdCounties === "undefined" ? {} : hummingbirdCounties;
const profile = element("profile");
const scene = element("map-scene");
const showAllButton = element("show-all");
const resetButton = element("reset-map");
let showAll = false;
const ages = { HY: "Hatch year", AHY: "After hatch year", SY: "Second year", ASY: "After second year" };
const formatDate = date => new Date(date + "T00:00:00Z").toLocaleDateString("en-US", {
  year: "numeric", month: "short", day: "numeric", timeZone: "UTC"
});

for (const filter of [species, season, county]) {
  const values = [...new Set(records.map(bird => bird[filter.id]))].sort();
  for (const value of values) filter.add(new Option(value, value));
  filter.addEventListener("change", () => {
    if (filter === county) showAll = false;
    render();
  });
}

showAllButton.addEventListener("click", () => {
  county.value = "";
  showAll = true;
  render();
  element("gallery-title").focus({ preventScroll: true });
});

resetButton.addEventListener("click", () => {
  county.value = "";
  showAll = false;
  render();
  showAllButton.focus({ preventScroll: true });
});

function photo(filename, alt) {
  const image = document.createElement("img");
  image.src = "assets/hummingbirds/" + filename;
  image.alt = alt;
  image.loading = "lazy";
  return image;
}

function showProfile(bird) {
  const name = bird.species + " Hummingbird";
  element("profile-title").textContent = name;
  element("profile-details").textContent = [
    formatDate(bird.date), bird.county + " County, Texas",
    ages[bird.age] || bird.age, bird.sex === "M" ? "Male" : "Female"
  ].join(" · ");
  element("profile-story").textContent = bird.story || (bird.photos.length ? "" : "No photo available for this encounter.");
  element("profile-photos").replaceChildren(...bird.photos.map((file, i) => photo(file, name + ", photo " + (i + 1))));
  profile.showModal();
}

function render() {
  const matching = records.filter(bird =>
    (!species.value || bird.species === species.value) && (!season.value || bird.season === season.value)
  );
  const selected = county.value;
  const center = counties[selected];
  scene.classList.toggle("is-zoomed", Boolean(center));
  if (center) {
    scene.style.setProperty("--map-x", -center[0] + "%");
    scene.style.setProperty("--map-y", -center[1] + "%");
  }
  resetButton.hidden = !selected && !showAll;
  element("gallery-title").textContent = selected ? selected + " County birds" : "Bird gallery";

  scene.querySelectorAll(".marker").forEach(marker => marker.remove());
  for (const [name, [x, y]] of Object.entries(counties)) {
    const count = matching.filter(bird => bird.county === name).length;
    if ((!count && name !== selected) || (selected && name !== selected)) continue;
    const marker = document.createElement("button");
    marker.className = "marker";
    marker.style.left = x + "%";
    marker.style.top = y + "%";
    marker.textContent = count;
    marker.title = name + " County · " + count;
    marker.setAttribute("aria-label", name + " County, " + count + " records");
    marker.setAttribute("aria-pressed", String(county.value === name));
    marker.addEventListener("click", () => {
      county.value = county.value === name ? "" : name;
      showAll = false;
      render();
      element("gallery-title").focus({ preventScroll: matchMedia("(min-width: 52rem)").matches });
    });
    scene.append(marker);
  }

 const visible = (selected
  ? matching.filter(bird => bird.county === selected)
  : showAll ? matching : []
).toSorted((a, b) => Number(b.photos.length > 0) - Number(a.photos.length > 0));
  element("status").textContent = !records.length
    ? "The banding records could not be loaded."
    : selected || showAll
      ? visible.length + (visible.length === 1 ? " record" : " records") + (selected ? " in " + selected + " County" : "")
      : "Choose a county on the map or select Show all birds.";
  element("gallery").replaceChildren(...visible.map(bird => {
    const card = document.createElement("button");
    card.className = "card";
    const name = document.createElement("strong");
    name.textContent = bird.species + " Hummingbird";
    const details = document.createElement("span");
    details.textContent = bird.county + " County · " + formatDate(bird.date);
    if (bird.photos.length) card.append(photo(bird.photos[0], ""));
    card.append(name, details);
    card.addEventListener("click", () => showProfile(bird));
    return card;
  }));
}

render();
