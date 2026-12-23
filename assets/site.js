(function () {
  var KEY = "sq-theme";

  function readStore(k) {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  }
  function writeStore(k, v) {
    try { localStorage.setItem(k, v); } catch (e) {}
  }
  function getTheme() {
    return document.documentElement.dataset.theme === "night" || readStore(KEY) === "night" ? "night" : "day";
  }
  function applyTheme(theme) {
    var next = theme === "night" ? "night" : "day";
    document.documentElement.dataset.theme = next;
    writeStore(KEY, next);
    var day = document.documentElement.dataset.daycolor || "#f7f3ea";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next === "night" ? "#000000" : day);
    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      var night = next === "night";
      btn.setAttribute("aria-pressed", night ? "true" : "false");
      btn.setAttribute("aria-label", night ? "切换到日间" : "切换到夜间");
    });
    document.dispatchEvent(new CustomEvent("sq-theme", { detail: next }));
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&" + "amp;")
      .replace(/</g, "&" + "lt;")
      .replace(/>/g, "&" + "gt;")
      .replace(/"/g, "&" + "quot;");
  }
  function splitTags(value) {
    if (Array.isArray(value)) return value.map(function (t) { return String(t).trim(); }).filter(Boolean);
    return String(value || "").split(/[、,，/|]/).map(function (t) { return t.trim(); }).filter(Boolean);
  }
  function splitRow(raw) {
    var s = String(raw || "").trim();
    if (s.charAt(0) === "|") s = s.slice(1);
    if (s.charAt(s.length - 1) === "|") s = s.slice(0, -1);
    var cells = [];
    var cur = "";
    for (var i = 0; i < s.length; i++) {
      if (s.charAt(i) === "\\" && s.charAt(i + 1) === "|") { cur += "|"; i++; continue; }
      if (s.charAt(i) === "|") { cells.push(cur.trim()); cur = ""; continue; }
      cur += s.charAt(i);
    }
    cells.push(cur.trim());
    return cells;
  }
  function parseArticle(md) {
    var lines = String(md || "").replace(/^\uFEFF/, "").split(/\r?\n/);
    var meta = {};
    var i = 0;
    while (i < lines.length && !lines[i].trim()) i++;
    if (lines[i] && lines[i].trim().charAt(0) === "|") {
      while (i < lines.length && lines[i].trim().charAt(0) === "|") {
        var cells = splitRow(lines[i]);
        i++;
        if (cells.length < 2) continue;
        if (/^:?-{2,}:?$/.test(cells[0].replace(/\s/g, ""))) continue;
        var key = cells[0].replace(/\*\*/g, "").trim();
        if (!key || key === "项目" || key === "键" || key === "字段") continue;
        meta[key] = cells.slice(1).join(" | ").trim();
      }
    }
    while (i < lines.length && !lines[i].trim()) i++;
    return { meta: meta, body: lines.slice(i).join("\n") };
  }
  function parsePassword(raw) {
    var s = String(raw || "").trim();
    if (!s || s === "无" || /^none$/i.test(s)) return { type: "none", pass: "" };
    var m = s.match(/^(完全|部分|full|part)\s*[:：]\s*([\s\S]*)$/i);
    if (!m) return { type: "none", pass: "" };
    var kind = m[1].toLowerCase();
    var type = m[1] === "完全" || kind === "full" ? "full" : "part";
    return { type: type, pass: m[2] };
  }
  function safeUrl(u) {
    return /^(https?:|mailto:|\.\/|\.\.\/|#|\/)/.test(u);
  }
  function renderInline(text, mask) {
    var codes = [];
    var src = escapeHtml(text).replace(/`([^`]+)`/g, function (_, c) {
      codes.push(c);
      return "\u0000" + (codes.length - 1) + "\u0000";
    });
    src = src.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, url) {
      if (!safeUrl(url)) return alt;
      return '<img alt="' + alt + '" src="' + url + '">';
    });
    src = src.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
      if (!safeUrl(url)) return label;
      var ext = /^https?:/.test(url) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + url + '"' + ext + ">" + label + "</a>";
    });
    src = src.replace(/\*\*([^*]+)\*\*/g, function (_, c) {
      if (mask) return '<span class="occlude" aria-label="已遮挡"><span class="occlude-text">' + c + "</span></span>";
      return "<span>" + c + "</span>";
    });
    src = src.replace(/(^|[^*])\*([^*\n]+)\*/g, function (_, a, c) {
      return a + "<em>" + c + "</em>";
    });
    src = src.replace(/\u0000(\d+)\u0000/g, function (_, i) {
      return "<code>" + codes[Number(i)] + "</code>";
    });
    return src;
  }
  function renderMarkdown(src, mask) {
    var lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
    var html = "";
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (line.indexOf("```") === 0) {
        var buf = [];
        i++;
        while (i < lines.length && lines[i].indexOf("```") !== 0) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        html += "<pre><code>" + escapeHtml(buf.join("\n")) + "</code></pre>";
        continue;
      }
      if (!line.trim()) { i++; continue; }
      if (/^(-{3,}|\*{3,})$/.test(line.trim())) { html += "<hr>"; i++; continue; }
      var h = /^(#{1,3})\s+(.*)$/.exec(line);
      if (h) {
        var lv = h[1].length;
        html += "<h" + lv + ">" + renderInline(h[2], mask) + "</h" + lv + ">";
        i++;
        continue;
      }
      if (/^>\s?/.test(line)) {
        var quote = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quote.push(lines[i].replace(/^>\s?/, ""));
          i++;
        }
        html += "<blockquote><p>" + renderInline(quote.join(" "), mask) + "</p></blockquote>";
        continue;
      }
      if (/^\s*[-*]\s+/.test(line)) {
        var items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
          i++;
        }
        html += "<ul>" + items.map(function (x) { return "<li>" + renderInline(x, mask) + "</li>"; }).join("") + "</ul>";
        continue;
      }
      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ordered = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          ordered.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
          i++;
        }
        html += "<ol>" + ordered.map(function (x) { return "<li>" + renderInline(x, mask) + "</li>"; }).join("") + "</ol>";
        continue;
      }
      var para = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        lines[i].indexOf("```") !== 0 &&
        !/^#{1,3}\s/.test(lines[i]) &&
        !/^>\s?/.test(lines[i]) &&
        !/^\s*[-*]\s+/.test(lines[i]) &&
        !/^\s*\d+[.)]\s+/.test(lines[i]) &&
        !/^(-{3,}|\*{3,})$/.test(lines[i].trim())
      ) {
        para.push(lines[i].trim());
        i++;
      }
      html += "<p>" + renderInline(para.join(" "), mask) + "</p>";
    }
    return html;
  }
  function cipherUrl(url, password) {
    var bytes = new TextEncoder().encode(String(url || ""));
    var key = new TextEncoder().encode(String(password || "0"));
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i] ^ key[i % key.length]);
    return btoa(bin);
  }
  function downloadText(name, text) {
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }
  var icons = {
    moon: '<svg class="icon-moon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M14.5 3.2a8.2 8.2 0 1 0 6.3 13.2A7 7 0 1 1 14.5 3.2z"/></svg>',
    sun: '<svg class="icon-sun" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor"/><g stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M4.8 4.8l1.6 1.6M17.6 17.6l1.6 1.6M19.2 4.8l-1.6 1.6M6.4 17.6l-1.6 1.6"/></g></svg>',
    key: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="8" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M11 12h9.5M17.2 12v2.4M20.2 12v1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5L8 12l7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chevR: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M10 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };

  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-theme-toggle]");
    if (!btn) return;
    applyTheme(getTheme() === "night" ? "day" : "night");
  });

  async function loadFooter() {
    var slot = document.getElementById("footer-slot");
    if (!slot) return;
    try {
      var res = await fetch("./footer.html", { cache: "no-cache" });
      if (!res.ok) throw new Error("footer");
      slot.innerHTML = await res.text();
    } catch (e) {
      slot.innerHTML = '<footer class="foot">制作凌铜xGrok</footer>';
    }
  }

  applyTheme(readStore(KEY) === "night" ? "night" : (document.documentElement.dataset.theme || "day"));
  loadFooter();

  window.Site = {
    getTheme: getTheme,
    applyTheme: applyTheme,
    escapeHtml: escapeHtml,
    splitTags: splitTags,
    parseArticle: parseArticle,
    parsePassword: parsePassword,
    renderMarkdown: renderMarkdown,
    cipherUrl: cipherUrl,
    downloadText: downloadText,
    icons: icons,
    readStore: readStore,
    writeStore: writeStore
  };
})();
