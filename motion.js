/* ============================================================
   motion.js —— Apple 风格动效（滚动入场、导航状态、轻微视差）
   纯渐进增强：JS 关闭 / 减少动态偏好时，内容照常显示。
   ============================================================ */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SELECTOR = [
    "main > .tag",
    "main > h2",
    "main > .doc-line",
    "section h2",
    "section .section-desc",
    ".grid > .project",
    ".card",
    ".gallery .photo",
    ".project-img",
    ".contact-line",
    ".stats-strip > .site-stat",
    ".log-list > .log-item",
    ".log-timeline > .log-entry",
    ".section-head .detail-link"
  ].join(", ");

  var items = Array.prototype.slice.call(document.querySelectorAll(SELECTOR));

  // 减少动态偏好 / 不支持 IntersectionObserver：直接全部显示
  if (reduce || !("IntersectionObserver" in window)) {
    root.classList.add("motion-ready");
    items.forEach(function (el) { el.classList.add("motion-item", "in-view"); });
    return;
  }

  root.classList.add("motion-ready");

  // 给每个元素加上错峰延迟（同一父级里依次出现）
  items.forEach(function (el) {
    el.classList.add("motion-item");
    var parent = el.parentElement;
    if (!parent) return;
    var siblings = Array.prototype.filter.call(parent.children, function (c) {
      return c.matches && c.matches(SELECTOR);
    });
    var idx = Math.max(0, siblings.indexOf(el));
    el.style.setProperty("--motion-delay", Math.min(idx, 7) * 70 + "ms");
  });

  // 滚动到视野内才入场
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in-view");
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  items.forEach(function (el) { io.observe(el); });

  // 数字条：进入视野后从 0 滚到目标数字
  var counters = Array.prototype.slice.call(document.querySelectorAll(".site-stat b[data-count]"));
  if (counters.length) {
    counters.forEach(function (el) { el.textContent = "0"; });
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        cio.unobserve(el);
        var target = parseFloat(el.getAttribute("data-count")) || 0;
        var suffix = el.getAttribute("data-suffix") || "";
        var start = null;
        var dur = 900;
        var step = function (ts) {
          if (start === null) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(eased * target) + suffix;
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  // 导航栏滚动状态
  var nav = document.querySelector("nav");
  if (nav) {
    var lastY = -1;
    var onScroll = function () {
      var y = window.scrollY || window.pageYOffset || 0;
      if (y === lastY) return;
      lastY = y;
      nav.classList.toggle("nav-scrolled", y > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // 首屏光晕跟随指针轻微移动（仅精确指针设备）
  var hero = document.querySelector(".hero");
  if (hero && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    var raf = 0, tx = 0, ty = 0;
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width - 0.5;
      ty = (e.clientY - r.top) / r.height - 0.5;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        hero.style.setProperty("--hero-x", tx.toFixed(3));
        hero.style.setProperty("--hero-y", ty.toFixed(3));
        raf = 0;
      });
    }, { passive: true });
    hero.addEventListener("pointerleave", function () {
      hero.style.setProperty("--hero-x", "0");
      hero.style.setProperty("--hero-y", "0");
    });
  }

  // 项目详情大图：随滚动轻微视差
  var pxEls = Array.prototype.slice.call(document.querySelectorAll(".project-img"));
  if (pxEls.length) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight || 768;
      pxEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -80 || r.top > vh + 80) return;
        var progress = (r.top + r.height / 2 - vh / 2) / vh;
        var y = Math.max(-16, Math.min(16, progress * -22));
        el.style.setProperty("--parallax-y", y.toFixed(1) + "px");
      });
      ticking = false;
    };
    var requestUpdate = function () {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    update();
  }
})();
