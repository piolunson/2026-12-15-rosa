(function () {
  "use strict";

  var STORAGE_KEY = "rosa-readings-v1";
  var A = 17.625;
  var B = 243.04;

  var PRESETS = {
    salon: { tAir: 21, rh: 45, tSurf: 14, room: "Salon" },
    sypialnia: { tAir: 18, rh: 55, tSurf: 9, room: "Sypialnia" },
    prysznic: { tAir: 24, rh: 85, tSurf: 16, room: "Łazienka" },
    gotowanie: { tAir: 23, rh: 70, tSurf: 13, room: "Kuchnia" }
  };

  var form = document.getElementById("form");
  var errorEl = document.getElementById("error");
  var resultEl = document.getElementById("result");
  var roomsEl = document.getElementById("rooms");
  var roomInput = document.getElementById("room");

  function satPressure(tC) {
    return 6.1094 * Math.exp((A * tC) / (tC + B));
  }

  function dewPoint(tC, rh) {
    var e = satPressure(tC) * (rh / 100);
    var ln = Math.log(e / 6.1094);
    return (B * ln) / (A - ln);
  }

  function absoluteHumidity(tC, rh) {
    var e = satPressure(tC) * (rh / 100);
    return (216.7 * e) / (tC + 273.15);
  }

  function surfaceRh(tAir, rh, tSurf) {
    var e = satPressure(tAir) * (rh / 100);
    return (e / satPressure(tSurf)) * 100;
  }

  function maxRh(tAir, tSurf) {
    return (satPressure(tSurf) / satPressure(tAir)) * 100;
  }

  function round1(n) {
    return Math.round(n * 10) / 10;
  }

  function fmt1(n) {
    return new Intl.NumberFormat("pl-PL", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }).format(n);
  }

  function fmt0(n) {
    return new Intl.NumberFormat("pl-PL", {
      maximumFractionDigits: 0
    }).format(n);
  }

  function readNumber(id) {
    var el = document.getElementById(id);
    var value = Number(String(el.value).replace(",", "."));
    return { el: el, value: value };
  }

  function validate() {
    var tAir = readNumber("t-air");
    var rh = readNumber("rh");
    var tSurf = readNumber("t-surf");
    var fields = [tAir, rh, tSurf];
    fields.forEach(function (f) { f.el.removeAttribute("aria-invalid"); });

    if (fields.some(function (f) { return !Number.isFinite(f.value); })) {
      return { error: "Wpisz liczby we wszystkich trzech polach." };
    }
    if (tAir.value < -30 || tAir.value > 50 || tSurf.value < -30 || tSurf.value > 50) {
      tAir.el.setAttribute("aria-invalid", "true");
      tSurf.el.setAttribute("aria-invalid", "true");
      return { error: "Temperatura musi być między −30 a 50°C." };
    }
    if (rh.value < 1 || rh.value > 100) {
      rh.el.setAttribute("aria-invalid", "true");
      return { error: "Wilgotność musi być między 1 a 100%." };
    }
    return {
      tAir: tAir.value,
      rh: rh.value,
      tSurf: tSurf.value
    };
  }

  function stateFor(margin) {
    if (margin <= 0) return "wet";
    if (margin < 2) return "edge";
    if (margin < 4) return "watch";
    return "dry";
  }

  function analyze(input) {
    var td = dewPoint(input.tAir, input.rh);
    var margin = input.tSurf - td;
    var ah = absoluteHumidity(input.tAir, input.rh);
    var srh = surfaceRh(input.tAir, input.rh, input.tSurf);
    var cap = maxRh(input.tAir, input.tSurf);
    var state = stateFor(margin);
    var drop = null;
    if (input.rh - 10 >= 5) {
      var td2 = dewPoint(input.tAir, input.rh - 10);
      drop = { rh: input.rh - 10, td: td2, state: stateFor(input.tSurf - td2) };
    }
    return { td: td, margin: margin, ah: ah, srh: srh, cap: cap, state: state, drop: drop };
  }

  function verdict(data, input) {
    if (data.state === "wet") {
      return "Woda osiądzie na szybie. Szkło jest chłodniejsze od punktu rosy o " + fmt1(Math.abs(data.margin)) + "°C.";
    }
    if (data.state === "edge") {
      return "Na granicy. Wystarczy, że szyba ostygnie o " + fmt1(data.margin) + "°C, i pojawi się para.";
    }
    if (data.state === "watch") {
      return "Jeszcze sucho, ale zapas to tylko " + fmt1(data.margin) + "°C. Przy mrozie na zewnątrz może zniknąć.";
    }
    return "Sucho. Szyba jest o " + fmt1(data.margin) + "°C cieplejsza od punktu rosy.";
  }

  function statusLabel(state) {
    if (state === "wet") return "Skropliny";
    if (state === "edge") return "Na granicy";
    if (state === "watch") return "Mały zapas";
    return "Sucho";
  }

  function advice(data, input) {
    var lines = [];
    if (data.cap < input.rh && data.cap > 0 && data.cap < 100) {
      lines.push("Żeby szyba została sucha, zejdź z wilgotnością do " + fmt0(Math.floor(data.cap)) + "% albo ogrzej szkło powyżej " + fmt1(data.td) + "°C.");
    } else if (data.state === "dry" && data.cap >= 100) {
      lines.push("Szyba jest co najmniej tak ciepła jak powietrze, więc ta wilgotność nie da skroplin.");
    }
    if (data.srh >= 80 && data.srh < 100) {
      lines.push("Przy szybie wilgotność przekracza 80%. Długotrwale sprzyja to pleśni na uszczelce i glifie.");
    }
    if (data.state === "wet" || data.state === "edge") {
      lines.push("Przewietrz krótko i mocno, 5–10 minut na przestrzał. Zimą uchylone okno na stałe tylko wychładza szybę.");
      lines.push("Nie susz tu prania i przymknij drzwi do łazienki po kąpieli.");
    }
    if (input.rh < 35 && data.state !== "wet") {
      lines.push("Powietrze jest suche (poniżej 35%). Skropliny mało prawdopodobne, za to śluzówki i drewno mogą cierpieć.");
    } else if (input.rh > 60 && data.state === "dry") {
      lines.push("W pokoju jest wilgotno (ponad 60%), ale szyba ma jeszcze zapas. Pilnuj chłodniejszych okien.");
    }
    if (data.drop) {
      var word = statusLabel(data.drop.state).toLowerCase();
      lines.push("Spadek wilgotności o 10 pp (do " + fmt0(data.drop.rh) + "%) obniża punkt rosy do " + fmt1(data.drop.td) + "°C — stan: " + word + ".");
    }
    return lines;
  }

  function placeMarks(input, data) {
    var temps = [input.tAir, input.tSurf, data.td];
    var min = Math.min.apply(null, temps);
    var max = Math.max.apply(null, temps);
    if (max - min < 1) {
      min -= 1;
      max += 1;
    }
    var pad = (max - min) * 0.12;
    min -= pad;
    max += pad;
    function left(t) {
      return ((t - min) / (max - min)) * 100;
    }
    document.getElementById("mark-air").style.left = left(input.tAir) + "%";
    document.getElementById("mark-glass").style.left = left(input.tSurf) + "%";
    document.getElementById("mark-dew").style.left = left(data.td) + "%";
    document.getElementById("leg-air").textContent = fmt1(input.tAir) + "°C";
    document.getElementById("leg-glass").textContent = fmt1(input.tSurf) + "°C";
    document.getElementById("leg-dew").textContent = fmt1(data.td) + "°C";
    document.getElementById("scale").setAttribute(
      "aria-label",
      "Powietrze " + fmt1(input.tAir) + " stopni, szyba " + fmt1(input.tSurf) + " stopni, punkt rosy " + fmt1(data.td) + " stopni."
    );
  }

  function showError(message) {
    errorEl.hidden = false;
    errorEl.textContent = message;
  }

  function render(input) {
    var data = analyze(input);
    errorEl.hidden = true;
    resultEl.hidden = false;
    resultEl.dataset.state = data.state;
    document.getElementById("verdict").textContent = statusLabel(data.state);
    document.getElementById("summary").textContent = verdict(data, input);
    document.getElementById("m-dew").textContent = fmt1(data.td) + "°C";
    document.getElementById("m-margin").textContent = (data.margin > 0 ? "+" : "") + fmt1(data.margin) + "°C";
    document.getElementById("m-ah").textContent = fmt1(data.ah) + " g/m³";
    document.getElementById("m-srh").textContent = data.srh > 100 ? "ponad 100%" : fmt0(data.srh) + "%";
    document.getElementById("m-max").textContent = data.cap >= 100 ? "dowolna" : fmt0(Math.floor(data.cap)) + "%";
    document.getElementById("m-drop").textContent = data.drop
      ? statusLabel(data.drop.state) + ", rosa " + fmt1(data.drop.td) + "°C"
      : "za niska RH";
    placeMarks(input, data);
    var list = document.getElementById("advice");
    list.replaceChildren();
    advice(data, input).forEach(function (line) {
      var li = document.createElement("li");
      li.textContent = line;
      list.appendChild(li);
    });
    return data;
  }

  function currentInput() {
    var parsed = validate();
    if (parsed.error) {
      showError(parsed.error);
      return null;
    }
    return parsed;
  }

  function recalculate() {
    var input = currentInput();
    if (!input) return null;
    return render(input);
  }

  function loadReadings() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data : [];
    } catch (err) {
      return [];
    }
  }

  function storeReadings(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
      return true;
    } catch (err) {
      showError("Nie udało się zapisać pomiaru w tej przeglądarce.");
      return false;
    }
  }

  function formatWhen(iso) {
    var date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("pl-PL", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function renderRooms() {
    var items = loadReadings();
    roomsEl.replaceChildren();
    if (!items.length) {
      var p = document.createElement("p");
      p.className = "empty";
      p.textContent = "Nic jeszcze nie zapisano.";
      roomsEl.appendChild(p);
      return;
    }
    items.forEach(function (item) {
      var li = document.createElement("li");
      var text = document.createElement("div");
      var title = document.createElement("p");
      title.textContent = item.name;
      var meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = formatWhen(item.savedAt) + " · " + fmt1(item.tAir) + "°C, " + fmt0(item.rh) + "%, szyba " + fmt1(item.tSurf) + "°C · " + statusLabel(item.state);
      text.appendChild(title);
      text.appendChild(meta);
      var actions = document.createElement("div");
      actions.className = "row-actions";
      var loadBtn = document.createElement("button");
      loadBtn.type = "button";
      loadBtn.textContent = "Wczytaj";
      loadBtn.addEventListener("click", function () {
        document.getElementById("t-air").value = String(item.tAir);
        document.getElementById("rh").value = String(item.rh);
        document.getElementById("t-surf").value = String(item.tSurf);
        roomInput.value = item.name;
        recalculate();
        form.scrollIntoView({ block: "start" });
      });
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "danger";
      delBtn.textContent = "Usuń";
      delBtn.addEventListener("click", function () {
        var next = loadReadings().filter(function (row) { return row.id !== item.id; });
        storeReadings(next);
        renderRooms();
      });
      actions.appendChild(loadBtn);
      actions.appendChild(delBtn);
      li.appendChild(text);
      li.appendChild(actions);
      roomsEl.appendChild(li);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    recalculate();
  });

  ["t-air", "rh", "t-surf"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", recalculate);
  });

  document.querySelectorAll("[data-preset]").forEach(function (button) {
    button.addEventListener("click", function () {
      var preset = PRESETS[button.getAttribute("data-preset")];
      document.getElementById("t-air").value = String(preset.tAir);
      document.getElementById("rh").value = String(preset.rh);
      document.getElementById("t-surf").value = String(preset.tSurf);
      if (!roomInput.value.trim()) roomInput.value = preset.room;
      recalculate();
    });
  });

  document.getElementById("save").addEventListener("click", function () {
    var input = currentInput();
    if (!input) return;
    var data = render(input);
    var name = roomInput.value.trim() || "Pomiar";
    var items = loadReadings();
    items.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name,
      tAir: round1(input.tAir),
      rh: round1(input.rh),
      tSurf: round1(input.tSurf),
      state: data.state,
      savedAt: new Date().toISOString()
    });
    if (storeReadings(items)) renderRooms();
  });

  recalculate();
  renderRooms();
})();
