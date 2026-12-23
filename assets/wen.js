(function () {
  var app = document.getElementById("app");
  var PAGE_KEY = "sq-page-size";

  function decodePart(s) {
    try { return decodeURIComponent(String(s).replace(/\+/g, "%20")); } catch (e) { return String(s); }
  }
  function route() {
    var q = new URLSearchParams(location.search);
    var p = q.get("p") || q.get("P") || "";
    var tag = q.get("tag") || q.get("TAG") || "";
    var raw = location.search.replace(/^\?/, "");
    var mt = raw.match(/(?:^|&)TAG\+([^&]*)/i);
    if (mt && !tag) tag = decodePart(mt[1]);
    var mp = raw.match(/(?:^|&)p\+([^&]*)/i);
    if (mp && !p) p = decodePart(mp[1]);
    p = String(p).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    return {
      p: p,
      tag: String(tag || "").trim(),
      page: Math.max(1, parseInt(q.get("page") || "1", 10) || 1)
    };
  }
  function pageSize() {
    var n = parseInt(Site.readStore(PAGE_KEY) || "10", 10);
    if (!n || n < 1) return 10;
    return Math.min(50, n);
  }
  function menuLink(tag, page) {
    var q = new URLSearchParams();
    if (tag) q.set("tag", tag);
    if (page > 1) q.set("page", String(page));
    var s = q.toString();
    return "./wen.html" + (s ? "?" + s : "");
  }
  function setBarHeight(bar) {
    document.documentElement.style.setProperty("--bar-h", bar.offsetHeight + "px");
  }
  function bindPagerHide(bar) {
    var lastY = window.scrollY;
    var up = 0;
    window.addEventListener("scroll", function () {
      if (document.documentElement.scrollHeight <= window.innerHeight + 8) {
        bar.classList.remove("is-away");
        return;
      }
      var y = window.scrollY;
      var dy = y - lastY;
      var unit = Math.max(28, Math.round(window.innerHeight * 0.045));
      if (y <= 4) {
        bar.classList.remove("is-away");
        up = 0;
      } else if (dy > 2) {
        up = 0;
        if (y > unit) bar.classList.add("is-away");
      } else if (dy < -2) {
        up += -dy;
        if (up > unit * 1.15) bar.classList.remove("is-away");
      }
      lastY = y;
    }, { passive: true });
  }

  function renderMenu(list, tag, page) {
    var filtered = tag
      ? list.filter(function (it) { return Site.splitTags(it.tags).indexOf(tag) >= 0; })
      : list.slice();
    var size = pageSize();
    var pages = Math.max(1, Math.ceil(filtered.length / size) || 1);
    var cur = Math.min(page, pages);
    var slice = filtered.slice((cur - 1) * size, cur * size);
    app.replaceChildren();

    var bar = document.createElement("div");
    bar.className = "pager";
    bar.innerHTML =
      '<a class="text-link" href="./">主页</a>' +
      '<label class="pager-size">每页 <input id="page-size" type="number" min="1" max="50" inputmode="numeric" value="' + size + '" aria-label="每页篇数"></label>' +
      '<div class="pager-nav"><button type="button" class="icon-btn" id="prev" aria-label="上一页">' + Site.icons.chevL + '</button><span id="page-label"></span><button type="button" class="icon-btn" id="next" aria-label="下一页">' + Site.icons.chevR + '</button></div>' +
      '<button type="button" class="icon-btn" data-theme-toggle aria-label="切换昼夜">' + Site.icons.moon + Site.icons.sun + "</button>";

    var wrap = document.createElement("div");
    wrap.className = "wrap";
    var h = document.createElement("h1");
    h.className = "page-title";
    h.textContent = tag ? "标签" : "菜单";
    var sub = document.createElement("p");
    sub.className = "sub";
    if (tag) {
      sub.append(document.createTextNode(tag + " · "));
      var back = document.createElement("a");
      back.href = "./wen.html";
      back.textContent = "全部文章";
      sub.appendChild(back);
    } else {
      sub.textContent = "点一行展开，右边进入阅读。";
    }
    var ul = document.createElement("ul");
    ul.className = "list";
    if (!slice.length) {
      var empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent = tag ? "这个标签下还没有文章。" : "菜单是空的。";
      ul.appendChild(empty);
    }
    slice.forEach(function (it) {
      var li = document.createElement("li");
      li.className = "row";
      var mainBtn = document.createElement("button");
      mainBtn.type = "button";
      mainBtn.className = "row-main";
      mainBtn.setAttribute("aria-expanded", "false");
      var id = document.createElement("span");
      id.className = "rid";
      id.textContent = it.id || "";
      var title = document.createElement("span");
      title.className = "rtitle";
      title.textContent = it.title || "无题";
      mainBtn.append(id, title);
      var tags = document.createElement("div");
      tags.className = "rtags";
      Site.splitTags(it.tags).forEach(function (t) {
        var a = document.createElement("a");
        a.href = "./wen.html?tag=" + encodeURIComponent(t);
        a.textContent = t;
        tags.appendChild(a);
      });
      var go = document.createElement("a");
      go.className = "go";
      go.href = "./wen.html?p=" + encodeURIComponent(String(it.id || "").toUpperCase());
      go.textContent = "阅读";
      var detail = document.createElement("div");
      detail.className = "detail";
      var ht = document.createElement("h3");
      ht.textContent = it.title || "无题";
      var sm = document.createElement("p");
      sm.textContent = it.summary || "";
      var tm = document.createElement("time");
      tm.textContent = it.time || "";
      detail.append(ht, sm, tm);
      mainBtn.addEventListener("click", function () {
        var open = li.classList.toggle("open");
        mainBtn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      li.append(mainBtn, tags, go, detail);
      ul.appendChild(li);
    });
    wrap.append(h, sub, ul);
    app.append(bar, wrap);
    bar.querySelector("#page-label").textContent = cur + " / " + pages;
    bar.querySelector("#prev").disabled = cur <= 1;
    bar.querySelector("#next").disabled = cur >= pages;
    bar.querySelector("#prev").addEventListener("click", function () {
      if (cur > 1) location.href = menuLink(tag, cur - 1);
    });
    bar.querySelector("#next").addEventListener("click", function () {
      if (cur < pages) location.href = menuLink(tag, cur + 1);
    });
    bar.querySelector("#page-size").addEventListener("change", function (e) {
      var n = parseInt(e.target.value, 10);
      if (!n || n < 1) n = 1;
      if (n > 50) n = 50;
      Site.writeStore(PAGE_KEY, String(n));
      location.href = menuLink(tag, 1);
    });
    setBarHeight(bar);
    bindPagerHide(bar);
  }

  function originLocked(info, pass) {
    if (!info.origin) return '<span class="muted">未填写</span>';
    if (pass.type === "none") {
      if (/^https?:\/\//i.test(info.origin)) {
        return '<a href="' + Site.escapeHtml(info.origin) + '" target="_blank" rel="noopener noreferrer">' + Site.escapeHtml(info.origin) + "</a>";
      }
      return Site.escapeHtml(info.origin);
    }
    return '<span class="cipher">加密 · ' + Site.escapeHtml(Site.cipherUrl(info.origin, pass.pass)) + "</span>";
  }

  async function renderArticle(id) {
    app.innerHTML =
      '<header class="topbar">' +
        '<button type="button" class="back" id="back">' + Site.icons.back + "<span>返回</span></button>" +
        '<span class="spacer"></span>' +
        '<div class="key-wrap">' +
          '<button type="button" class="icon-btn" id="key" hidden aria-label="输入密码">' + Site.icons.key + "</button>" +
          '<form class="keypop" id="keypop" hidden>' +
            "<p>在此处输入密码</p>" +
            '<input type="password" autocomplete="off" placeholder="密码" aria-label="密码">' +
            '<button type="submit" class="btn solid">确认</button>' +
            '<p class="form-err" id="key-err" hidden>密码不对。</p>' +
          "</form>" +
        "</div>" +
        '<button type="button" class="icon-btn" data-theme-toggle aria-label="切换昼夜">' + Site.icons.moon + Site.icons.sun + "</button>" +
      "</header>" +
      '<article class="wrap read" id="read"><p class="sub">正在取文章…</p></article>';
    var bar = app.querySelector(".topbar");
    setBarHeight(bar);
    document.getElementById("back").addEventListener("click", function () {
      var ref = document.referrer || "";
      if (ref.indexOf("wen.html") >= 0 && history.length > 1) history.back();
      else location.href = "./wen.html";
    });
    var read = document.getElementById("read");
    var md = "";
    try {
      var res = await fetch("./post/" + encodeURIComponent(id) + ".md", { cache: "no-cache" });
      if (!res.ok) throw new Error("missing");
      md = await res.text();
    } catch (e) {
      read.innerHTML = '<p class="empty">没有找到文章 ' + Site.escapeHtml(id) + '。</p><p><a href="./wen.html">返回菜单</a></p>';
      return;
    }
    var parsed = Site.parseArticle(md);
    var meta = parsed.meta;
    var info = {
      id: meta["ID"] || meta["id"] || id,
      time: meta["发布时间"] || "",
      title: meta["标题"] || "无题",
      summary: meta["简介"] || "",
      tags: meta["标签"] || "",
      origin: meta["原地址"] || "",
      passRaw: meta["密码"] || ""
    };
    var pass = Site.parsePassword(info.passRaw);
    document.title = info.title + " · 杉原夜季";
    var tagsHtml = Site.splitTags(info.tags).map(function (t) {
      return '<a href="./wen.html?tag=' + encodeURIComponent(t) + '">' + Site.escapeHtml(t) + "</a>";
    }).join("");
    read.innerHTML =
      '<p class="meta-k">文章ID</p><p class="meta-v rid">' + Site.escapeHtml(info.id) + "</p>" +
      '<p class="meta-k">发布时间</p><p class="meta-v">' + Site.escapeHtml(info.time) + "</p>" +
      '<h1 class="read-title">' + Site.escapeHtml(info.title) + "</h1>" +
      '<p class="meta-k">简介</p><p class="summary">' + Site.escapeHtml(info.summary) + "</p>" +
      '<p class="meta-k">标签</p><p class="rtags">' + (tagsHtml || '<span class="muted">无</span>') + "</p>" +
      '<p class="meta-k">原地址</p><p class="meta-v" id="origin">' + originLocked(info, pass) + "</p>" +
      '<div id="body-slot"></div>';
    var slot = document.getElementById("body-slot");
    function revealOrigin() {
      var box = document.getElementById("origin");
      if (!info.origin) { box.textContent = "未填写"; return; }
      if (/^https?:\/\//i.test(info.origin)) {
        box.innerHTML = '<a href="' + Site.escapeHtml(info.origin) + '" target="_blank" rel="noopener noreferrer">' + Site.escapeHtml(info.origin) + "</a>";
      } else box.textContent = info.origin;
    }
    if (pass.type === "full") {
      var form = document.createElement("form");
      form.className = "lock";
      form.innerHTML = "<p>这篇文章需要密码。</p>" +
        '<input type="password" autocomplete="off" placeholder="输入密码" aria-label="密码">' +
        '<button type="submit" class="btn solid">打开</button>' +
        '<p class="form-err" hidden>密码不对。</p>';
      slot.appendChild(form);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (form.querySelector("input").value !== pass.pass) {
          form.querySelector(".form-err").hidden = false;
          form.classList.remove("shake");
          void form.offsetWidth;
          form.classList.add("shake");
          return;
        }
        slot.innerHTML = '<div class="prose">' + Site.renderMarkdown(parsed.body, false) + "</div>";
        revealOrigin();
      });
    } else if (pass.type === "part") {
      slot.innerHTML = '<div class="prose" id="prose">' + Site.renderMarkdown(parsed.body, true) + "</div>";
      var key = document.getElementById("key");
      var pop = document.getElementById("keypop");
      key.hidden = false;
      key.addEventListener("click", function () {
        pop.hidden = !pop.hidden;
        if (!pop.hidden) pop.querySelector("input").focus();
      });
      pop.addEventListener("submit", function (e) {
        e.preventDefault();
        var err = document.getElementById("key-err");
        if (pop.querySelector("input").value !== pass.pass) { err.hidden = false; return; }
        err.hidden = true;
        pop.hidden = true;
        key.hidden = true;
        document.querySelectorAll("#prose .occlude").forEach(function (el) {
          el.classList.remove("occlude");
          el.removeAttribute("aria-label");
        });
        revealOrigin();
      });
    } else {
      slot.innerHTML = '<div class="prose">' + Site.renderMarkdown(parsed.body, false) + "</div>";
    }
  }

  async function main() {
    var r = route();
    if (r.p) {
      await renderArticle(r.p);
      Site.applyTheme(Site.getTheme());
      return;
    }
    var list = [];
    try {
      var res = await fetch("./cd.json", { cache: "no-cache" });
      if (!res.ok) throw new Error("menu");
      var data = await res.json();
      list = Array.isArray(data) ? data : (data.items || []);
    } catch (e) {
      app.innerHTML = '<div class="wrap"><p class="empty">菜单没有取到。请确认 cd.json 和页面在同一目录。</p></div>';
      return;
    }
    renderMenu(list, r.tag, r.page);
    Site.applyTheme(Site.getTheme());
  }
  main();
})();
