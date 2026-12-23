(function () {
  var TAGS = ["机械放置", "完全固定", "无限寸止", "伪装拘束", "绝顶禁止"];
  var menu = [];
  function el(id) { return document.getElementById(id); }
  function cell(v) {
    return String(v || "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  }
  function currentTags() {
    var set = [];
    document.querySelectorAll("[data-tag]").forEach(function (box) {
      if (box.checked) set.push(box.dataset.tag);
    });
    Site.splitTags(el("extra-tags").value).forEach(function (t) {
      if (set.indexOf(t) < 0) set.push(t);
    });
    return set;
  }
  function passCell() {
    var type = el("pass-type").value;
    if (type === "full") return "完全:" + el("pass").value;
    if (type === "part") return "部分:" + el("pass").value;
    return "无";
  }
  function buildMd() {
    var id = el("pid").value.trim().toUpperCase();
    return [
      "| 项目 | 内容 |",
      "| --- | --- |",
      "| ID | " + cell(id) + " |",
      "| 发布时间 | " + cell(el("ptime").value) + " |",
      "| 标题 | " + cell(el("ptitle").value) + " |",
      "| 简介 | " + cell(el("psummary").value) + " |",
      "| 标签 | " + cell(currentTags().join("、")) + " |",
      "| 原地址 | " + cell(el("porigin").value) + " |",
      "| 密码 | " + cell(passCell()) + " |",
      "",
      el("pbody").value.replace(/\s+$/, ""),
      ""
    ].join("\n");
  }
  function buildItem() {
    return {
      id: el("pid").value.trim().toUpperCase(),
      time: el("ptime").value,
      title: el("ptitle").value.trim(),
      summary: el("psummary").value.trim(),
      tags: currentTags()
    };
  }
  function mergedMenu() {
    var item = buildItem();
    var next = menu.map(function (x) { return Object.assign({}, x); });
    var i = -1;
    next.forEach(function (x, idx) {
      if (String(x.id).toUpperCase() === item.id) i = idx;
    });
    if (i >= 0) next[i] = Object.assign({}, next[i], item);
    else next.unshift(item);
    return next;
  }
  function validate() {
    var id = el("pid").value.trim().toUpperCase();
    var err = el("err");
    if (!/^[A-Z0-9]+$/.test(id)) {
      err.hidden = false;
      err.textContent = "文章 ID 只能是数字和大写字母。";
      return "";
    }
    if (!el("ptitle").value.trim()) {
      err.hidden = false;
      err.textContent = "请填写标题。";
      return "";
    }
    if (el("pass-type").value !== "none" && !el("pass").value) {
      err.hidden = false;
      err.textContent = "启用密码时请填写密码。";
      return "";
    }
    err.hidden = true;
    el("pid").value = id;
    return id;
  }
  function fillPicker() {
    var pick = el("pick");
    var cur = pick.value;
    pick.replaceChildren();
    var blank = document.createElement("option");
    blank.value = "";
    blank.textContent = "新建";
    pick.appendChild(blank);
    menu.forEach(function (it) {
      var o = document.createElement("option");
      o.value = it.id;
      o.textContent = (it.id || "") + " · " + (it.title || "");
      pick.appendChild(o);
    });
    if ([].some.call(pick.options, function (o) { return o.value === cur; })) pick.value = cur;
  }
  function applyTags(tags) {
    document.querySelectorAll("[data-tag]").forEach(function (box) {
      box.checked = tags.indexOf(box.dataset.tag) >= 0;
    });
    el("extra-tags").value = tags.filter(function (t) { return TAGS.indexOf(t) < 0; }).join("、");
  }
  function fillFromItem(item) {
    el("pid").value = item.id || "";
    el("ptime").value = item.time || "";
    el("ptitle").value = item.title || "";
    el("psummary").value = item.summary || "";
    applyTags(Site.splitTags(item.tags));
  }
  async function loadMd(id) {
    try {
      var res = await fetch("./post/" + encodeURIComponent(id) + ".md", { cache: "no-cache" });
      if (!res.ok) throw new Error("no");
      var parsed = Site.parseArticle(await res.text());
      var m = parsed.meta;
      if (m["发布时间"]) el("ptime").value = m["发布时间"];
      if (m["标题"]) el("ptitle").value = m["标题"];
      if (m["简介"]) el("psummary").value = m["简介"];
      el("porigin").value = m["原地址"] || "";
      if (m["标签"]) applyTags(Site.splitTags(m["标签"]));
      var pass = Site.parsePassword(m["密码"] || "");
      el("pass-type").value = pass.type === "none" ? "none" : pass.type;
      el("pass").disabled = pass.type === "none";
      el("pass").value = pass.pass || "";
      el("pbody").value = parsed.body;
      el("status").textContent = "已读入 post/" + id + ".md";
    } catch (e) {
      el("pbody").value = "";
      el("porigin").value = "";
      el("status").textContent = "菜单里有这篇，但 post/" + id + ".md 还没取到。可以直接写正文再下载。";
    }
  }
  function fresh() {
    el("pid").value = "";
    el("ptime").value = new Date().toISOString().slice(0, 10);
    el("ptitle").value = "";
    el("psummary").value = "";
    el("porigin").value = "";
    el("pbody").value = "";
    el("pass-type").value = "none";
    el("pass").value = "";
    el("pass").disabled = true;
    applyTags([]);
    el("status").textContent = "新建一篇。";
    el("err").hidden = true;
  }

  el("pid").addEventListener("input", function () {
    var pos = el("pid").selectionStart;
    el("pid").value = el("pid").value.toUpperCase();
    if (pos != null) el("pid").setSelectionRange(pos, pos);
  });
  el("pass-type").addEventListener("change", function () {
    var on = el("pass-type").value !== "none";
    el("pass").disabled = !on;
    if (!on) el("pass").value = "";
  });
  el("mark").addEventListener("click", function () {
    var box = el("pbody");
    var a = box.selectionStart || 0;
    var b = box.selectionEnd || 0;
    var sel = box.value.slice(a, b) || "遮挡文字";
    box.value = box.value.slice(0, a) + "**" + sel + "**" + box.value.slice(b);
    box.focus();
    box.setSelectionRange(a + 2, a + 2 + sel.length);
  });
  el("preview").addEventListener("click", function () {
    var box = el("preview-box");
    box.hidden = false;
    box.innerHTML = '<div class="prose">' + Site.renderMarkdown(el("pbody").value, el("pass-type").value === "part") + "</div>";
  });
  el("show-md").addEventListener("click", function () {
    if (!validate()) return;
    var pre = el("md-out");
    pre.hidden = false;
    pre.textContent = buildMd();
  });
  el("down-md").addEventListener("click", function () {
    var id = validate();
    if (!id) return;
    Site.downloadText(id + ".md", buildMd());
  });
  el("down-cd").addEventListener("click", function () {
    if (!validate()) return;
    var next = mergedMenu();
    menu = next;
    Site.downloadText("cd.json", JSON.stringify(next, null, 2) + "\n");
    el("count").textContent = "菜单共 " + next.length + " 篇。请用下载的 cd.json 覆盖站点根目录那一份。";
    fillPicker();
    el("pick").value = el("pid").value;
  });
  el("pick").addEventListener("change", async function () {
    var id = el("pick").value;
    if (!id) { fresh(); return; }
    var item = null;
    menu.forEach(function (x) { if (x.id === id) item = x; });
    if (item) fillFromItem(item);
    await loadMd(id);
  });

  async function init() {
    fresh();
    try {
      var res = await fetch("./cd.json", { cache: "no-cache" });
      if (res.ok) {
        var data = await res.json();
        menu = Array.isArray(data) ? data : [];
      }
    } catch (e) {}
    fillPicker();
    el("count").textContent = "已拉取菜单 " + menu.length + " 篇。下载 cd.json 时会按当前表单补齐或覆盖同 ID。";
  }
  init();
})();
