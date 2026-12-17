(function () {
  var m = location.pathname.match(/\/pr-preview\/pr-(\d+)\//);
  if (!m) return;
  var pre = "vorschau-pr" + m[1] + ":";
  var P = Storage.prototype, get = P.getItem, set = P.setItem, del = P.removeItem;
  P.getItem = function (k) { return get.call(this, pre + k); };
  P.setItem = function (k, v) { return set.call(this, pre + k, v); };
  P.removeItem = function (k) { return del.call(this, pre + k); };
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = "Vorschau PR " + m[1];
    b.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:99999;padding:3px 9px;border-radius:999px;" +
      "background:#f5b400;color:#1a1200;font:600 12px/1.4 system-ui,sans-serif;pointer-events:none;opacity:.9";
    document.body.appendChild(b);
  });
})();
