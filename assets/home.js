(function () {
  var TAGS = [
    { name: "机械放置", day: "#d5e0ea", night: "#1c2c38" },
    { name: "完全固定", day: "#e6ddd2", night: "#2a261f" },
    { name: "无限寸止", day: "#f3e3c6", night: "#3a2e1a" },
    { name: "伪装拘束", day: "#eddede", night: "#3a292b" },
    { name: "绝顶禁止", day: "#ead4d1", night: "#3c2220" }
  ];
  var FALLBACK = ["#e7c7ba", "#d18b96", "#e6d2a8", "#a88aaa"];
  var aurora = document.getElementById("aurora");
  var hero = document.getElementById("hero");
  var heroPhoto = document.getElementById("hero-photo");
  var signEl = document.getElementById("sign");
  var tagWindow = document.getElementById("tag-window");
  var photoEl = document.getElementById("photo");
  var capEl = document.getElementById("photo-cap");
  var toast = document.getElementById("toast");
  var askTitle = document.getElementById("ask-title");
  var askControls = document.getElementById("ask-controls");
  var meal = document.getElementById("meal");
  var hint = document.getElementById("hint");
  var photos = [];
  var photoIndex = 0;
  var toastTimer = 0;
  var pixiv = "https://www.pixiv.net/users/18311212";

  function paintAurora(colors) {
    colors.slice(0, 4).forEach(function (c, i) {
      aurora.style.setProperty("--c" + (i + 1), c);
    });
  }
  paintAurora(FALLBACK);

  function night() { return document.documentElement.dataset.theme === "night"; }
  function paintWindow(tag) {
    tagWindow.style.background = night() ? tag.night : tag.day;
    tagWindow.querySelectorAll(".tag").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.name === tag.name ? "true" : "false");
    });
  }
  TAGS.forEach(function (tag) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tag";
    btn.dataset.name = tag.name;
    btn.textContent = tag.name;
    btn.addEventListener("click", function () { paintWindow(tag); });
    tagWindow.appendChild(btn);
  });
  document.addEventListener("sq-theme", function () {
    var current = tagWindow.querySelector('.tag[aria-pressed="true"]');
    if (!current) return;
    var tag = TAGS.filter(function (t) { return t.name === current.dataset.name; })[0];
    if (tag) paintWindow(tag);
  });

  function showPhoto(i) {
    if (!photos.length) return;
    photoIndex = (i + photos.length) % photos.length;
    var item = photos[photoIndex];
    photoEl.hidden = false;
    photoEl.src = item.src;
    photoEl.alt = item.text || "精选照片";
    capEl.textContent = item.text || "";
  }
  function showToast() {
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.hidden = true; }, 5000);
  }
  document.getElementById("toast-x").addEventListener("click", function () {
    toast.hidden = true;
    clearTimeout(toastTimer);
  });
  document.getElementById("photo-next").addEventListener("click", function () {
    if (photos.length < 2) return showPhoto(0);
    var n = photoIndex;
    while (n === photoIndex) n = Math.floor(Math.random() * photos.length);
    showPhoto(n);
  });
  document.getElementById("photo-pin").addEventListener("click", function () {
    var item = photos[photoIndex];
    if (!item) return;
    heroPhoto.style.backgroundImage = "url(" + JSON.stringify(item.src) + ")";
    hero.classList.add("pinned");
    showToast();
  });

  function setSign(lines) {
    signEl.replaceChildren();
    var use = (lines || []).filter(Boolean);
    if (!use.length) use = ["夜还很长。"];
    use.forEach(function (line, i) {
      if (i) signEl.appendChild(document.createElement("br"));
      signEl.appendChild(document.createTextNode(line));
    });
  }
  function linesOf(data) {
    if (!data) return [];
    if (typeof data === "string") return [data];
    if (Array.isArray(data)) return data.map(String);
    if (Array.isArray(data.lines)) return data.lines.map(String);
    if (typeof data.sign === "string") return [data.sign];
    if (Array.isArray(data.sign)) return data.sign.map(String);
    return [];
  }

  function buildMeal() {
    askTitle.textContent = "想吃什么饭饭？";
    askControls.replaceChildren();
    var seg = document.createElement("div");
    seg.className = "seg";
    seg.setAttribute("role", "group");
    seg.setAttribute("aria-label", "想吃什么");
    var left = document.createElement("button");
    left.type = "button";
    left.textContent = "大席";
    var right = document.createElement("button");
    right.type = "button";
    right.textContent = "家常菜";
    seg.append(left, right);
    askControls.appendChild(seg);

    var banquet = document.createElement("div");
    var p1 = document.createElement("p");
    p1.textContent = "来看看我的小说，请移步P站";
    var go = document.createElement("a");
    go.className = "btn solid";
    go.href = pixiv;
    go.target = "_blank";
    go.rel = "noopener noreferrer";
    go.textContent = "移步";
    banquet.append(p1, go);

    var home = document.createElement("div");
    var please = document.createElement("p");
    please.textContent = "请";
    var input = document.createElement("input");
    input.type = "text";
    input.placeholder = "输入文章ID";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.setAttribute("enterkeyhint", "go");
    input.setAttribute("aria-label", "文章ID");
    var orLine = document.createElement("p");
    orLine.textContent = "或";
    var menu = document.createElement("a");
    menu.className = "btn";
    menu.href = "./wen.html";
    menu.textContent = "查看菜单";
    var query = document.createElement("button");
    query.type = "button";
    query.className = "btn solid";
    query.hidden = true;
    query.textContent = "查询";
    var err = document.createElement("p");
    err.className = "form-err";
    err.hidden = true;
    home.append(please, input, orLine, menu, query, err);
    meal.replaceChildren(banquet, home);

    function show(which) {
      meal.hidden = false;
      banquet.hidden = which !== "banquet";
      home.hidden = which !== "home";
      left.setAttribute("aria-pressed", which === "banquet" ? "true" : "false");
      right.setAttribute("aria-pressed", which === "home" ? "true" : "false");
    }
    left.addEventListener("click", function () { show("banquet"); });
    right.addEventListener("click", function () { show("home"); });
    input.addEventListener("input", function () {
      var has = input.value.trim().length > 0;
      orLine.hidden = has;
      menu.hidden = has;
      query.hidden = !has;
      err.hidden = true;
    });
    function jump() {
      var id = input.value.trim().toUpperCase();
      if (!id) return;
      if (!/^[A-Z0-9]+$/.test(id)) {
        err.hidden = false;
        err.textContent = "只能是数字和大写字母。";
        return;
      }
      location.href = "./wen.html?p=" + encodeURIComponent(id);
    }
    query.addEventListener("click", jump);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); jump(); }
    });
  }
  document.getElementById("hungry").addEventListener("click", buildMeal);

  function renderSocial(links) {
    var box = document.getElementById("social");
    var items = [
      ["P站", links.pixiv || ""],
      ["推特X", links.x || links.twitter || ""],
      ["QQ群", links.qq || ""]
    ];
    box.replaceChildren();
    items.forEach(function (pair) {
      if (pair[1]) {
        var a = document.createElement("a");
        a.href = pair[1];
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = pair[0];
        box.appendChild(a);
      } else {
        var s = document.createElement("span");
        s.className = "dead";
        s.title = "链接还没写上";
        s.textContent = pair[0];
        box.appendChild(s);
      }
    });
  }

  async function load() {
    try {
      var res = await fetch("./qm.json", { cache: "no-cache" });
      setSign(res.ok ? linesOf(await res.json()) : []);
    } catch (e) { setSign([]); }
    try {
      var pres = await fetch("./photo.json", { cache: "no-cache" });
      if (pres.ok) {
        var data = await pres.json();
        photos = (data.photos || []).map(function (p) {
          return { src: p.src, text: p.text || p.caption || "" };
        }).filter(function (p) { return p.src; });
        showPhoto(0);
        if (data.hint && data.hint.src) {
          hint.src = data.hint.src;
          hint.alt = data.hint.alt || "夜里的一碗饭";
        }
      }
    } catch (e) {}
    try {
      var lres = await fetch("./links.json", { cache: "no-cache" });
      if (lres.ok) {
        var links = await lres.json();
        if (links.pixiv) pixiv = links.pixiv;
        renderSocial(links);
        return;
      }
    } catch (e) {}
    renderSocial({ pixiv: pixiv });
  }
  load();
})();
