(function () {
  "use strict";
  var C = window.CLAWS, SETS = window.NAILS.sets;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); }, span = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var online = location.protocol === "https:"; // TikTok only works on a public https site
  // Only asks for photos listed under savedPhotos in config.js, so missing ones never cause 404 errors.
  function ifThere(src, yes, no) { if ((C.savedPhotos || []).indexOf(src.split("/").pop()) < 0) { if (no) no(); return; } var i = new Image(); i.onload = yes; i.onerror = no || null; i.src = src; }
  function setImage(i) { return C.setImages ? C.setImages[i] : "img/set-" + (i + 1) + ".webp"; }

  /* ---------- The film: scroll position drives the 3D and the words ---------- */
  var film = $("top"), story = null, root = document.documentElement;
  function show(el, o, y) { el.style.opacity = o.toFixed(3); el.style.transform = "translate3d(0," + (y || 0).toFixed(1) + "px,0)"; el.inert = o < .5; el.style.visibility = o > .01 ? "visible" : "hidden"; }
  function scrolled() {
    var flat = root.classList.contains("no-3d");
    var p = clamp(window.scrollY / Math.max(1, film.offsetHeight - window.innerHeight));
    if (!flat) {
      var h = 1 - span(p, .03, .13), a = span(p, .24, .32) * (1 - span(p, .62, .68)), b = span(p, .82, .9);
      show($("hero"), h, (1 - h) * -60); show($("since"), h); show($("dot"), h);
      show($("say-1"), a, (1 - span(p, .24, .32)) * 50 - span(p, .62, .68) * 40); show($("say-2"), b, (1 - b) * 50);
      if (story) story.progress(p);
    }
    $("nav").classList.toggle("solid", window.scrollY > film.offsetHeight - 90);
    slideSets();
  }

  /* ---------- Sets: the row slides sideways while the page scrolls ---------- */
  $("rail").innerHTML = SETS.map(function (s, i) {
    return '<button type="button" class="set" data-set="' + i + '"><span class="pic"><img src="' + setImage(i) + '" alt="' + esc(s.nails.join(", ")) + '" width="960" height="1200" loading="lazy"></span><b>' + esc(s.name) + "</b><small>Book this set</small></button>";
  }).join("");
  var sets = $("sets"), rail = $("rail"), cards = [].slice.call(rail.children), wide = window.matchMedia("(min-width:861px)");
  function sizeSets() { sets.style.height = wide.matches && !calm.matches ? Math.round(rail.scrollWidth - window.innerWidth + window.innerHeight) + "px" : ""; }
  function slideSets() {
    if (!wide.matches || calm.matches) { rail.style.transform = ""; cards.forEach(function (c) { c.style.transform = ""; }); return; }
    var b = sets.getBoundingClientRect(), max = b.height - window.innerHeight, x = Math.min(max, Math.max(0, -b.top));
    if (b.top > window.innerHeight || b.bottom < 0) return;
    rail.style.transform = "translate3d(" + -x.toFixed(1) + "px,0,0)";
    cards.forEach(function (c) { // each card turns a little as it crosses the screen
      var m = (c.offsetLeft - x + c.offsetWidth / 2) / window.innerWidth - .5; m = Math.max(-.8, Math.min(.8, m));
      c.style.transform = "perspective(1100px) rotateY(" + (-m * 24).toFixed(2) + "deg) translateZ(" + (-Math.abs(m) * 90).toFixed(1) + "px)";
    });
  }
  // Tabbing to a set scrolls the page to it. Otherwise the browser shifts the hidden row sideways and it stays shifted.
  rail.addEventListener("focusin", function (e) {
    var c = e.target.closest(".set"), stage = rail.parentNode; if (!c || !wide.matches || calm.matches || !c.matches(":focus-visible")) return;
    var max = sets.offsetHeight - window.innerHeight, x = Math.min(max, Math.max(0, c.offsetLeft + c.offsetWidth / 2 - window.innerWidth / 2));
    stage.scrollLeft = 0; window.scrollTo({ top: sets.getBoundingClientRect().top + window.scrollY + x, behavior: "instant" });
  });
  rail.parentNode.addEventListener("scroll", function () { this.scrollLeft = 0; });
  sizeSets(); window.addEventListener("resize", function () { sizeSets(); scrolled(); }); window.addEventListener("load", sizeSets);
  window.addEventListener("scroll", scrolled, { passive: true }); scrolled();

  function noFilm() { root.classList.add("no-3d"); $("still").hidden = false; ["hero", "since", "dot", "say-1", "say-2"].forEach(function (id) { $(id).removeAttribute("style"); $(id).inert = false; }); sizeSets(); }
  $("scene").addEventListener("webglcontextlost", function () { story = null; root.classList.remove("is-3d"); noFilm(); }); // the phone can drop the 3D at any time
  if (!window.createStory) noFilm();
  else {
    var im = C.images || {};
    window.createStory({ canvas: $("scene"), labels: [].slice.call($("tags").children), images: { hand: im.hand || "img/hand.webp", colour: im.colour || "img/nail-colour.webp", art: im.art || "img/nail-art.webp", satin: im.satin || "img/satin.webp" } })
      .then(function (s) { story = window.story = s; root.classList.add("is-3d"); scrolled(); }).catch(noFilm);
  }

  /* headings and pictures arrive once, when they are first seen */
  if ("IntersectionObserver" in window && !calm.matches) {
    var eye = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); eye.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
    document.querySelectorAll("main section:not(.film) h2, #deepa-photo").forEach(function (el) { el.classList.add("arrive"); eye.observe(el); });
  }

  /* ---------- Pictures. TikTok shows its own cover image; nothing plays on the page ---------- */
  function cover(box, id, title) {
    if (!online) return;
    when(box, function () {
      var f = document.createElement("iframe"); f.referrerPolicy = "strict-origin-when-cross-origin"; f.title = title; f.tabIndex = -1;
      f.src = "https://www.tiktok.com/player/v1/" + id + "?controls=0&description=0&music_info=0&rel=0";
      f.addEventListener("load", function () { setTimeout(function () { f.classList.add("ready"); }, 900); }); box.appendChild(f);
    });
  }
  // Until TikTok's picture arrives (or where it is blocked) the tile is a finished cover of its own.
  $("photos").innerHTML = C.work.map(function (w) {
    return '<figure><div class="shot" style="--tone:' + esc(w.tone || "#c92a72") + '">' + (w.image ? '<img src="' + esc(w.image) + '" alt="' + esc(w.title) + '" loading="lazy">' :
      "<strong>" + esc(w.title) + '</strong><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>Watch on TikTok</span>') +
      '</div><a class="cover-link" target="_blank" rel="noopener" href="https://www.tiktok.com/@__clawsbydips__/video/' + esc(w.id) + '" aria-label="Watch ' + esc(w.title) + ' on TikTok"></a><figcaption><b>' + esc(w.title) + '</b><a class="text-link" href="#book" data-service="' + esc(w.service) + '">Book this</a></figcaption></figure>';
  }).join("");
  [].forEach.call($("photos").children, function (f, i) { 
    var w = C.work[i], box = f.querySelector(".shot"), file = "photos/work-" + (i + 1) + ".jpg"; if (w.image) return;
    // A saved photo wins. Without one, TikTok shows its own cover picture.
    ifThere(file, function () { box.innerHTML = '<img src="' + file + '" alt="' + esc(w.title) + '">'; }, function () { cover(box, w.id, w.title); });
  });
  ifThere(C.deepaPhoto, function () { $("deepa-photo").innerHTML = '<img src="' + esc(C.deepaPhoto) + '" alt="Deepa Shrestha">'; }, function () {
    $("deepa-photo").innerHTML = "<strong>Deepa Shrestha</strong><span>Founder and nail educator</span>"; cover($("deepa-photo"), C.deepaPost, "Photo of Deepa Shrestha");
  });

  /* ---------- Reviews ---------- */
  // Cards move one step every 1.5 seconds: sideways on a computer, upwards on a phone, so each one stays long enough to read.
  var BEAT = 1500, track = $("track"), step = 0, held = false, seen = false, tall = window.matchMedia("(max-width:860px)");
  function reviewCard(r, copy) {
    return '<figure class="review"' + (copy ? ' aria-hidden="true" data-copy' : "") + '><div class="review-top"><b>' + esc(r.about || "") + '</b><span class="stars" role="img" aria-label="' + r.stars + ' out of 5 stars">' + "\u2605".repeat(r.stars) + "</span></div><blockquote>\u201c" + esc(r.text) +
      '\u201d</blockquote><figcaption><i aria-hidden="true">' + esc(r.name.charAt(0)) + "</i><span><b>" + esc(r.name) + "</b>Google review</span></figcaption></figure>";
  }
  track.innerHTML = C.reviews.map(function (r) { return reviewCard(r); }).join("") + C.reviews.map(function (r) { return reviewCard(r, true); }).join("");
  function slide(smooth) {
    var a = track.children[0], b = track.children[step]; if (!a) return;
    track.style.transition = smooth ? "" : "none";
    track.style.transform = tall.matches ? "translateY(" + (a.offsetTop - b.offsetTop) + "px)" : "translateX(" + (a.offsetLeft - b.offsetLeft) + "px)";
    if (!smooth) track.offsetWidth; // apply at once
  }
  if (C.reviews.length > 3 && !calm.matches) {
    ["pointerenter", "pointerdown"].forEach(function (n) { $("quotes").addEventListener(n, function () { held = true; }); });
    ["pointerleave", "pointerup", "pointercancel"].forEach(function (n) { $("quotes").addEventListener(n, function () { held = false; }); });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (l) { seen = l[0].isIntersecting; }, { threshold: .3 }).observe($("quotes")); else seen = true;
    window.addEventListener("resize", function () { slide(false); });
    setInterval(function () {
      if (held || !seen || document.hidden) return;
      if (step >= C.reviews.length) { step = 0; slide(false); } // the copies look the same, so this jump is invisible
      step += 1; slide(true);
    }, BEAT);
  } else $("quotes").classList.add("still");
  $("reviews").hidden = !C.reviews.length;
  $("all-reviews").href = "https://www.google.com/maps/search/?api=1&query=ClawsbyDips%20Beauty%20Lounge%20%26%20Academy&query_place_id=" + C.googlePlace;
  $("add-review").href = "https://search.google.com/local/writereview?placeid=" + C.googlePlace;
  if (C.logo) ifThere(C.logo, function () { document.querySelectorAll("[data-logo]").forEach(function (s) { s.innerHTML = '<img src="' + esc(C.logo) + '" alt="">'; }); });
  function when(el, fn) {
    if (!("IntersectionObserver" in window)) return fn();
    var o = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: "500px" }); o.observe(el);
  }

  /* ---------- Services, classes, map, footer ---------- */
  $("service-list").innerHTML = C.services.map(function (g) {
    return '<div class="line"><h3>' + esc(g.group) + "</h3><ul>" + (g.note ? '<li class="note">' + esc(g.note) + "</li>" : "") + g.items.map(function (s) {
      return '<li><a href="#book" data-service="' + esc(s[0]) + '">' + esc(g.note ? "Book the package" : s[0]) + (s[1] ? " <small>" + esc(s[1]) + "</small>" : "") + "</a></li>";
    }).join("") + "</ul></div>";
  }).join("");
  $("class-list").innerHTML = C.classes.map(function (c) { return '<li><a href="#book" data-service="' + esc(c[0]) + '"><b>' + esc(c[0]) + "</b><span>" + esc(c[1]) + (c[2] ? " " + esc(c[2]) : "") + "</span></a></li>"; }).join("");

  $("places").innerHTML = C.branches.map(function (b) {
    return '<article><button type="button" aria-expanded="false"><b>' + esc(b.name) + "</b><span>" + esc(b.city) + "</span></button><div><p>" + esc(b.landmark) + "</p>" + (b.hours ? "<p>" + esc(b.hours) + "</p>" : "") +
      '<a class="tel" href="tel:+977' + esc(b.phone) + '">' + esc(b.phone) + '</a><p class="place-links"><a class="text-link" href="#book" data-branch="' + esc(b.name) + '">Book here</a><a class="text-link" target="_blank" rel="noopener" href="' + esc(b.map) + '">Directions</a></p></div></article>';
  }).join("");
  var places = [].slice.call($("places").children), mapReady = false, place = 0;
  function showPlace(n) {
    place = n; places.forEach(function (p, i) { p.classList.toggle("on", i === n); p.querySelector("button").setAttribute("aria-expanded", i === n); });
    var b = C.branches[n];
    $("map").innerHTML = '<img src="' + esc((C.mapImages || {})[b.name] || b.mapImage) + '" alt="Street map around Claws by Dips ' + esc(b.name) + '"><svg class="pin" viewBox="0 0 32 42" aria-hidden="true"><path d="M16 1C7.700 1 1 7.600 1 15.800 1 27 16 41 16 41s15-14 15-25.200C31 7.600 24.300 1 16 1Z"/><circle cx="16" cy="15.500" r="5.500"/></svg>' +
      (mapReady ? '<iframe title="Google map of Claws by Dips ' + esc(b.name) + '" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=' + encodeURIComponent(b.pin) + '&z=17&output=embed"></iframe>'
        : '<a class="map-open" target="_blank" rel="noopener" href="' + esc(b.map) + '">Open in Google Maps</a><a class="map-credit" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">\u00a9 OpenStreetMap contributors</a>');
  }
  places.forEach(function (p, i) { p.querySelector("button").addEventListener("click", function () { showPlace(i); }); });
  showPlace(0); when($("map"), function () { mapReady = true; showPlace(place); });

  $("foot-visit").innerHTML = C.branches.map(function (b) { return '<li><a target="_blank" rel="noopener" href="' + esc(b.map) + '"><b>' + esc(b.name) + "</b>" + esc(b.landmark) + "</a></li>"; }).join("");
  $("foot-call").innerHTML = '<li><a href="tel:+977' + esc(C.mainPhone) + '"><b>Main line</b>' + esc(C.mainPhone) + "</a></li>" + C.branches.map(function (b) { return '<li><a href="tel:+977' + esc(b.phone) + '"><b>' + esc(b.name) + "</b>" + esc(b.phone) + "</a></li>"; }).join("");
  $("quick-wa").href = "https://wa.me/977" + C.mainPhone + "?text=" + encodeURIComponent("Hello Clawsbydips, I have a question.");
  function quick() { var r = $("book").getBoundingClientRect(); $("quick").classList.toggle("show", window.scrollY > film.offsetHeight - 200 && !(r.top < window.innerHeight * .7 && r.bottom > window.innerHeight * .4)); }
  window.addEventListener("scroll", quick, { passive: true }); quick();

  /* ---------- Booking: four small pickers ---------- */
  var form = $("form"), pick = { service: "", branch: "", date: "", time: "" }, chosen = null;
  function isClass() { return C.classes.some(function (c) { return c[0] === pick.service; }); }
  function isNails() { return C.services.some(function (g) { return (g.group === "Nails" || g.note) && g.items.some(function (s) { return s[0] === pick.service; }); }); }

  // Dates and times are always Nepal's, whatever time zone the visitor's phone uses.
  function nepalNow() { return new Date(Date.now() + 345 * 60000); } // UTC+5:45, read with getUTC*
  function iso(d) { return d.toISOString().slice(0, 10); }
  function nice(day, o) { o.timeZone = "UTC"; return new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", o); }
  function hour24(t) { var m = t.match(/(\d+):(\d+) (am|pm)/); return (m[1] % 12) + (m[3] === "pm" ? 12 : 0) + m[2] / 60; }
  function openTimes(day) { var n = nepalNow(); return C.times.filter(function (t) { return day !== iso(n) || hour24(t) > n.getUTCHours() + n.getUTCMinutes() / 60 + .5; }); }
  var today = iso(nepalNow()), firstDay = openTimes(today).length ? today : iso(new Date(nepalNow().getTime() + 864e5)), lastDay = iso(new Date(nepalNow().getTime() + 120 * 864e5)), month = firstDay.slice(0, 7);
  function shift(m, n) { var p = m.split("-"); return iso(new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1))).slice(0, 7); }

  function option(key, value, html) { return '<button type="button" class="opt" data-value="' + esc(value) + '" aria-pressed="' + (pick[key] === value) + '">' + html + "</button>"; }
  var fill = {
    service: function () {
      return C.services.map(function (g) { return "<p>" + esc(g.note ? "Package" : g.group) + '</p><div class="opts">' + g.items.map(function (s) { return option("service", s[0], esc(s[0]) + (s[1] ? " <small>" + esc(s[1]) + "</small>" : "")); }).join("") + "</div>"; }).join("") +
        '<p>Classes</p><div class="opts">' + C.classes.map(function (c) { return option("service", c[0], esc(c[0])); }).join("") + "</div>";
    },
    branch: function () { return '<div class="rows">' + C.branches.map(function (b) { return option("branch", b.name, "<b>" + esc(b.name) + "</b><small>" + esc(b.landmark) + "</small>"); }).join("") + "</div>"; },
    time: function () {
      var list = openTimes(pick.date || "x"), part = function (name, a, b) { var t = list.filter(function (x) { var h = hour24(x); return h >= a && h < b; }); return t.length ? "<p>" + name + '</p><div class="opts three">' + t.map(function (x) { return option("time", x, x); }).join("") + "</div>" : ""; };
      return part("Morning", 0, 12) + part("Afternoon", 12, 17) + part("Evening", 17, 24) || "<p>No times left that day. Choose another date.</p>";
    },
    date: function () {
      var start = new Date(month + "-01T00:00:00Z"), n = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0)).getUTCDate(), out = "";
      for (var i = 0; i < start.getUTCDay(); i++) out += "<i></i>";
      for (var d = 1; d <= n; d++) { var x = month + "-" + (d < 10 ? "0" : "") + d; out += '<button type="button" class="day' + (x === today ? " today" : "") + '" data-value="' + x + '" aria-pressed="' + (x === pick.date) + '" aria-label="' + nice(x, { weekday: "long", day: "numeric", month: "long" }) + '"' + (x < firstDay || x > lastDay ? " disabled" : "") + ">" + d + "</button>"; }
      var arrow = function (n, off, d, l) { return '<button type="button" class="turn" data-turn="' + n + '" aria-label="' + l + '"' + (off ? " disabled" : "") + '><svg viewBox="0 0 24 24"><path d="' + d + '"/></svg></button>'; };
      return '<div class="cal-top"><b>' + nice(month + "-01", { month: "long", year: "numeric" }) + "</b>" + arrow(-1, month <= firstDay.slice(0, 7), "M15 5l-7 7 7 7", "Previous month") + arrow(1, month >= lastDay.slice(0, 7), "M9 5l7 7-7 7", "Next month") + "</div>" +
        '<div class="week" aria-hidden="true"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div><div class="days">' + out + "</div>";
    }
  };
  var open = null;
  function popOf(key) { return form.querySelector('.pick[data-key="' + key + '"] .pop'); }
  function closePop(focus) { if (!open) return; popOf(open).hidden = true; var b = $("p-" + open); b.setAttribute("aria-expanded", "false"); if (focus) b.focus({ preventScroll: true }); open = null; }
  function openPop(key) {
    closePop(); open = key; var pop = popOf(key); pop.innerHTML = fill[key](); pop.hidden = false; $("p-" + key).setAttribute("aria-expanded", "true");
    var r = pop.getBoundingClientRect(), over = r.bottom - window.innerHeight + 16; if (over > 0) window.scrollBy({ top: Math.min(over, r.top - 90), behavior: calm.matches ? "auto" : "smooth" });
  }
  function paint() {
    var cls = isClass();
    var text = { service: pick.service, branch: pick.branch, date: pick.date && nice(pick.date, { weekday: "short", day: "numeric", month: "short" }), time: pick.time };
    for (var k in text) { var b = $("p-" + k); b.lastElementChild.textContent = text[k] || "Choose"; b.classList.toggle("set-ok", !!text[k]); }
    form.querySelector('[data-key="date"]').hidden = form.querySelector('[data-key="time"]').hidden = cls; $("class-note").hidden = !cls;
    $("chosen").hidden = !(chosen && isNails());
  }
  form.addEventListener("click", function (e) {
    var head = e.target.closest(".pick > button"); if (head) { var k = head.parentNode.dataset.key; return open === k ? closePop() : openPop(k); }
    var turn = e.target.closest("[data-turn]"); if (turn) { month = shift(month, +turn.dataset.turn); popOf("date").innerHTML = fill.date(); return; }
    var opt = e.target.closest("[data-value]"); if (!opt) return;
    var key = open; pick[key] = opt.dataset.value; if (key === "date" && openTimes(pick.date).indexOf(pick.time) < 0) pick.time = "";
    setError(key, ""); paint(); closePop(true);
    var next = { service: "branch", branch: "date", date: "time" }[key]; // carry on to the next empty one
    if (next && !pick[next] && !(isClass() && next === "date")) openPop(next);
  });
  document.addEventListener("pointerdown", function (e) { if (open && !e.target.closest('.pick[data-key="' + open + '"]')) closePop(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePop(true); });
  form.addEventListener("input", function (e) { var k = e.target.id; if (k === "name" || k === "phone") setError(k, ""); });
  paint();

  function goBook() { form.hidden = false; $("done").hidden = true; paint(); form.scrollIntoView(); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-service],[data-branch],[data-set]"); if (!a || form.contains(a)) return;
    e.preventDefault();
    if (a.dataset.service) { pick.service = a.dataset.service; setError("service", ""); }
    if (a.dataset.branch) { pick.branch = a.dataset.branch; setError("branch", ""); }
    if (a.dataset.set) { chosen = +a.dataset.set; chosen = { name: SETS[chosen].name, nails: SETS[chosen].nails, img: setImage(chosen) }; pick.service = "Gel extension"; setError("service", ""); $("chosen-img").src = chosen.img; $("chosen-name").textContent = chosen.name; }
    goBook();
  });
  $("chosen-x").addEventListener("click", function () { chosen = null; paint(); });

  function setError(key, msg) { $("err-" + key).textContent = msg || ""; var el = $(key) || $("p-" + key); if (el) { if (msg) el.setAttribute("aria-invalid", "true"); else el.removeAttribute("aria-invalid"); } return !msg; }
  function validate() {
    var digits = $("phone").value.replace(/\D/g, ""), cls = isClass();
    var bad = [["service", !pick.service && "Choose a service."], ["branch", !pick.branch && "Choose a salon."], ["date", !cls && !pick.date && "Choose a date."], ["time", !cls && !pick.time && "Choose a time."],
      ["name", !$("name").value.trim() && "Enter your name."], ["phone", (digits.length < 7 || digits.length > 15 || !/^[0-9+()\-\s]{7,20}$/.test($("phone").value.trim())) && "Enter a phone number we can reach you on."]].filter(function (b) { return !setError(b[0], b[1]); });
    if (bad.length) { var el = $(bad[0][0]) || $("p-" + bad[0][0]); el.focus(); }
    return !bad.length;
  }
  function save(data, tries) {
    return fetch(C.sheetUrl, { method: "POST", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) }) // plain text avoids a CORS preflight that Google rejects
      .then(function (r) { return r.json(); }).then(function (r) { if (!r.ok) throw new Error(r.error); })
      .catch(function (e) { if (tries > 0) return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return save(data, tries - 1); }); throw e; });
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); closePop();
    if (!validate() || $("website").value) return; // "website" is only ever filled in by spam bots
    var cls = isClass(), branch = C.branches.filter(function (b) { return b.name === pick.branch; })[0];
    var data = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), type: cls ? "Class" : "Appointment", branch: branch.name, service: pick.service,
      date: cls ? "" : pick.date, time: cls ? "" : pick.time, look: chosen && isNails() ? chosen.name + ": " + chosen.nails.join(", ") : "",
      name: $("name").value.trim(), phone: $("phone").value.trim(), note: $("note").value.trim()
    };
    var lines = ["Branch: " + data.branch, (cls ? "Class: " : "Service: ") + data.service, data.look && "Nail set: " + data.look,
      !cls && "Date: " + nice(data.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }), !cls && "Time: " + data.time, "Name: " + data.name, "Phone: " + data.phone, data.note && "Note: " + data.note].filter(Boolean).join("\n");
    var hello = cls ? "Hello Clawsbydips, I'd like to know more about a class." : "Hello Clawsbydips, I'd like to book an appointment.";
    var url = "https://wa.me/" + branch.whatsapp + "?text=" + encodeURIComponent(hello + "\n\n" + lines), status = $("done-status");
    if (C.sheetUrl) {
      status.textContent = "Saving your request…";
      save(data, 1).then(function () { status.textContent = "We have your request. Send the WhatsApp message too, and we’ll reply there to confirm."; },
        function () { status.textContent = "Your request couldn’t be saved online, so please send the WhatsApp message. That’s how we’ll get it."; });
    } else status.textContent = "Your booking reaches us when you send the message. We’ll reply there to confirm.";
    $("done-summary").textContent = lines; $("done-wa").href = url; $("done-call").href = "tel:+977" + branch.phone; $("done-call").textContent = "Call " + branch.name;
    form.hidden = true; $("done").hidden = false; $("done").focus({ preventScroll: true }); $("book").scrollIntoView();
    window.open(url, "_blank", "noopener");
  });
  $("again").addEventListener("click", function () { $("note").value = ""; pick.date = pick.time = ""; goBook(); });
})();
