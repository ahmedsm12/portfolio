/* ==========================================================================
   ملف إنجاز المعلم الطالب — Interactive UI, Smooth File Previewer & Charts
   ========================================================================== */

(function () {
  "use strict";

  // 1. Mobile drawer navigation
  var sidebar = document.getElementById("sidebar");
  var backdrop = document.getElementById("sidebarBackdrop");
  var menuBtn = document.getElementById("mobileMenuBtn");

  function openMenu() {
    if (!sidebar || !backdrop) return;
    sidebar.classList.add("open");
    backdrop.classList.add("open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    if (!sidebar || !backdrop) return;
    sidebar.classList.remove("open");
    backdrop.classList.remove("open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      if (sidebar.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });
  }
  if (backdrop) backdrop.addEventListener("click", closeMenu);

  document.querySelectorAll(".toc-list a[href^='#']").forEach(function (a) {
    a.addEventListener("click", function () {
      if (window.innerWidth <= 980) closeMenu();
    });
  });

  // 2. Active TOC scroll spy
  var tocLinks = Array.from(document.querySelectorAll(".toc-list a[href^='#']"));
  var observedTargets = tocLinks
    .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedTargets.length) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var id = entry.target.id;
            tocLinks.forEach(function (link) {
              link.classList.toggle("active", link.getAttribute("href") === "#" + id);
            });
          }
        });
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
    );
    observedTargets.forEach(function (el) { observer.observe(el); });
  }

  // 3. Filter & live search for the Complete Evidence Archive
  var searchInput = document.getElementById("archiveSearch");
  var chips = Array.from(document.querySelectorAll(".filter-chip[data-filter]"));
  var archiveItems = Array.from(document.querySelectorAll("[data-archive-category]"));
  var countEl = document.getElementById("archiveCount");
  var activeFilter = "all";

  function applyFilter() {
    var q = (searchInput ? searchInput.value : "").trim().toLowerCase();
    var visible = 0;
    archiveItems.forEach(function (item) {
      var cat = item.getAttribute("data-archive-category") || "";
      var text = (item.textContent || "").toLowerCase();
      var show = (activeFilter === "all" || cat === activeFilter) && (!q || text.indexOf(q) !== -1);
      item.style.display = show ? "" : "none";
      if (show) visible++;
    });
    if (countEl) {
      countEl.textContent = "عرض " + visible + " من أصل " + archiveItems.length + " ملفًا موثقًا";
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      chips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      activeFilter = chip.getAttribute("data-filter") || "all";
      applyFilter();
    });
  });
  if (searchInput) searchInput.addEventListener("input", applyFilter);
  applyFilter();

  // 4. Expand / Collapse all forum discussions helper
  var expandForumBtn = document.getElementById("toggleAllForums");
  if (expandForumBtn) {
    var expanded = false;
    expandForumBtn.addEventListener("click", function () {
      expanded = !expanded;
      document.querySelectorAll("#forum-discussions details.reader-item").forEach(function (d) {
        d.open = expanded;
      });
      expandForumBtn.textContent = expanded ? "طيّ جميع المناقشات" : "فتح جميع المناقشات";
    });
  }

  // 5. Smooth In-Browser File Preview Modal (Works on Mobile & Desktop!)
  var modal = document.getElementById("previewModal");
  var modalBackdrop = document.getElementById("previewBackdrop");
  var modalClose = document.getElementById("previewCloseBtn");
  var modalTitle = document.getElementById("previewTitle");
  var modalBadge = document.getElementById("previewBadge");
  var modalBody = document.getElementById("previewBody");
  var modalMeta = document.getElementById("previewMeta");
  var modalOpenTab = document.getElementById("previewOpenTab");
  var modalDownload = document.getElementById("previewDownload");
  var lastFocusedEl = null;

  function renderPdfWithPdfJs(url, container) {
    if (typeof window.pdfjsLib === "undefined") {
      container.innerHTML =
        '<div class="pv-note">لأفضل تجربة عرض لملف PDF، يمكنك فتحه مباشرة في تبويب جديد أو تحميله من الأزرار أعلاه.</div>' +
        '<iframe class="pv-pdf-iframe" src="' + url + '" title="معاينة PDF"></iframe>';
      return;
    }
    try {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
    } catch (e) {}

    container.innerHTML =
      '<div class="pv-pdf-status" id="pdfStatus">جارٍ تحميل صفحات ملف PDF...</div>' +
      '<div class="pv-pdf-pages" id="pdfPages"></div>';

    var statusEl = container.querySelector("#pdfStatus");
    var pagesEl = container.querySelector("#pdfPages");

    window.pdfjsLib
      .getDocument(url)
      .promise.then(function (pdf) {
        var total = pdf.numPages;
        var limit = Math.min(total, 15);
        statusEl.textContent =
          total > limit
            ? "عرض أول " + limit + " صفحة من أصل " + total + " صفحة — للبقية افتح الملف في تبويب جديد."
            : "عدد الصفحات: " + total + " — مرّر للأسفل لتصفح جميع الصفحات";

        var chain = Promise.resolve();
        for (var p = 1; p <= limit; p++) {
          (function (pageNum) {
            chain = chain.then(function () {
              return pdf.getPage(pageNum).then(function (page) {
                var baseScale = window.innerWidth <= 720 ? 1.15 : 1.45;
                var viewport = page.getViewport({ scale: baseScale });
                var canvas = document.createElement("canvas");
                var ctx = canvas.getContext("2d");
                canvas.width = viewport.width;
                canvas.height = viewport.height;
                pagesEl.appendChild(canvas);
                return page.render({ canvasContext: ctx, viewport: viewport }).promise;
              });
            });
          })(p);
        }
      })
      .catch(function () {
        // Fallback smoothly (e.g. local file:// CORS restriction) to native browser PDF embed + direct open link
        container.innerHTML =
          '<div class="pv-note">إذا لم تظهر صفحات PDF تلقائيًا على هاتفك أو عند الفتح المحلي، اضغط زر <strong>«فتح في تبويب جديد»</strong> أعلاه لعرضه بملء الشاشة.</div>' +
          '<iframe class="pv-pdf-iframe" src="' + url + '" title="معاينة PDF"></iframe>';
      });
  }

  function guessTitle(linkEl, href) {
    var card = linkEl.closest(".evidence-item, .cert-card, tr, details");
    if (card) {
      var h = card.querySelector(".evidence-title, .cert-title, summary");
      if (h) return h.textContent.replace(/\s+/g, " ").trim();
      var td = card.querySelector("td");
      if (td && card.tagName === "TR") return td.textContent.replace(/\s+/g, " ").trim();
    }
    var t = (linkEl.textContent || "").replace(/[←→&larr;&rarr;]/g, "").trim();
    if (t && t.length > 4 && t !== "فتح" && t !== "عرض") return t;
    return href.split("/").pop();
  }

  function openPreview(href, titleText, triggerEl) {
    if (!modal || !modalBody) return;
    lastFocusedEl = triggerEl || document.activeElement;

    var previews = window.PORTFOLIO_PREVIEWS || {};
    var info = previews[href];
    var ext = (href.split(".").pop() || "").toUpperCase();

    modalTitle.textContent = titleText || href.split("/").pop();
    modalBadge.textContent = (info && info.format) || ext;
    modalOpenTab.setAttribute("href", href);
    modalDownload.setAttribute("href", href);
    modalDownload.setAttribute("download", href.split("/").pop());

    if (info && info.sizeKb) {
      modalMeta.textContent = "حجم الملف: " + info.sizeKb + " كيلوبايت • اضغط Esc أو زر إغلاق للعودة دون فقدان موضعك";
    } else {
      modalMeta.textContent = "اضغط Esc أو زر إغلاق للعودة دون فقدان موضعك";
    }

    modalBody.scrollTop = 0;

    if (info && (info.type === "html" || info.type === "slides" || info.type === "sheet")) {
      modalBody.innerHTML = '<div class="pv-doc">' + info.html + "</div>";
    } else if (ext === "JPG" || ext === "JPEG" || ext === "PNG" || ext === "WEBP" || (info && info.type === "image")) {
      modalBody.innerHTML =
        '<div class="pv-image-wrap"><img src="' + href + '" alt="' + titleText.replace(/"/g, "&quot;") + '"></div>';
    } else if (ext === "PDF" || (info && info.type === "pdf")) {
      renderPdfWithPdfJs(href, modalBody);
    } else {
      modalBody.innerHTML =
        '<div class="pv-note">اضغط زر «فتح في تبويب جديد» أو «تحميل» أعلاه لاستعراض هذا الملف.</div>';
    }

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    setTimeout(function () {
      if (modalClose) modalClose.focus();
    }, 60);
  }

  function closePreview() {
    if (!modal || !modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    setTimeout(function () {
      if (!modal.classList.contains("is-open") && modalBody) {
        modalBody.innerHTML = "";
      }
    }, 220);
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  if (modalClose) modalClose.addEventListener("click", closePreview);
  if (modalBackdrop) modalBackdrop.addEventListener("click", closePreview);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePreview();
  });

  // Intercept all clicks on local attachment links inside files/ for smooth in-page preview
  document.querySelectorAll('a[href^="files/"]').forEach(function (link) {
    link.addEventListener("click", function (e) {
      // Allow Ctrl/Cmd/Shift click to still open in a new tab naturally
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
      e.preventDefault();
      var href = link.getAttribute("href");
      openPreview(href, guessTitle(link, href), link);
    });
  });

  // Ensure all non-hash links keep target="_blank" for safe new-tab fallback
  document.querySelectorAll("a[href]").forEach(function (link) {
    var href = link.getAttribute("href") || "";
    if (!href.startsWith("#") && !href.startsWith("mailto:") && !href.startsWith("tel:")) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    }
  });

  // 6. Action Research Charts (Chart.js — MIT Open Source)
  if (typeof Chart !== "undefined") {
    Chart.defaults.font.family = '"IBM Plex Sans Arabic", "Segoe UI", sans-serif';
    Chart.defaults.color = "#525962";

    var scoreCtx = document.getElementById("researchScoreChart");
    if (scoreCtx) {
      new Chart(scoreCtx, {
        type: "bar",
        data: {
          labels: ["الاختبار القبلي", "الاختبار البعدي"],
          datasets: [{
            label: "المتوسط الحسابي (من 10)",
            data: [5.4, 8.8],
            backgroundColor: ["#8c734b", "#1b4d5c"],
            borderRadius: 4,
            maxBarThickness: 72
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { rtl: true } },
          scales: {
            y: { beginAtZero: true, max: 10, ticks: { stepSize: 2 }, grid: { color: "#ebe8e1" } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    var reasoningCtx = document.getElementById("researchReasoningChart");
    if (reasoningCtx) {
      new Chart(reasoningCtx, {
        type: "bar",
        data: {
          labels: ["التفسير والتعليل المنطقي (%)", "متوسط الأداء المعرفي العام (%)", "الالتزام بمعايير الأداء (%)"],
          datasets: [
            { label: "قبلي", data: [25, 58, 52], backgroundColor: "#c9b898", borderRadius: 3, maxBarThickness: 36 },
            { label: "بعدي", data: [82, 86, 89], backgroundColor: "#1b4d5c", borderRadius: 3, maxBarThickness: 36 }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { position: "bottom" }, tooltip: { rtl: true } },
          scales: {
            y: { beginAtZero: true, max: 100, ticks: { callback: function (v) { return v + "%"; } }, grid: { color: "#ebe8e1" } },
            x: { grid: { display: false } }
          }
        }
      });
    }
  }

  // 7. Filter & live search for the Teachers Standards Matrix
  var stdSearch = document.getElementById("stdSearch");
  var stdChips = Array.from(document.querySelectorAll(".filter-chip[data-std-filter]"));
  var stdBlocks = Array.from(document.querySelectorAll(".std-domain-block[data-std-domain]"));
  var stdRows = Array.from(document.querySelectorAll("#standards-matrix tr.std-row"));
  var stdCountEl = document.getElementById("stdFilterCount");
  var activeStdFilter = "all";

  function applyStdFilter() {
    if (!stdRows.length) return;
    var q = (stdSearch ? stdSearch.value : "").trim().toLowerCase();
    var visibleTotal = 0;

    stdBlocks.forEach(function (block) {
      var dom = block.getAttribute("data-std-domain") || "";
      var domMatch = activeStdFilter === "all" || dom === activeStdFilter;
      var blockVisible = 0;
      var rowsInBlock = Array.from(block.querySelectorAll("tr.std-row"));
      var subRowsInBlock = Array.from(block.querySelectorAll("tr.std-sub-row"));

      rowsInBlock.forEach(function (r) {
        var text = (r.textContent || "").toLowerCase();
        var show = domMatch && (!q || text.indexOf(q) !== -1);
        r.style.display = show ? "" : "none";
        if (show) {
          blockVisible++;
          visibleTotal++;
        }
      });

      // Show a sub-header only if at least one row below it (before the next sub-header) is visible
      subRowsInBlock.forEach(function (sr) {
        var next = sr.nextElementSibling;
        var hasVisible = false;
        while (next && !next.classList.contains("std-sub-row")) {
          if (next.classList.contains("std-row") && next.style.display !== "none") {
            hasVisible = true;
            break;
          }
          next = next.nextElementSibling;
        }
        sr.style.display = hasVisible ? "" : "none";
      });

      block.style.display = domMatch && blockVisible > 0 ? "" : "none";
    });

    if (stdCountEl) {
      stdCountEl.textContent = "عرض " + visibleTotal + " من أصل " + stdRows.length + " معيارًا رسميًا";
    }
  }

  stdChips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      stdChips.forEach(function (c) { c.classList.remove("active"); });
      chip.classList.add("active");
      activeStdFilter = chip.getAttribute("data-std-filter") || "all";
      applyStdFilter();
    });
  });
  if (stdSearch) stdSearch.addEventListener("input", applyStdFilter);

  // If user clicks a std-chip while matrix is filtered out, reset filter so target row is visible
  document.querySelectorAll('a.std-chip[href^="#std-"]').forEach(function (chipLink) {
    chipLink.addEventListener("click", function () {
      var targetId = chipLink.getAttribute("href").slice(1);
      var targetRow = document.getElementById(targetId);
      if (targetRow && targetRow.style.display === "none") {
        activeStdFilter = "all";
        if (stdSearch) stdSearch.value = "";
        stdChips.forEach(function (c) {
          c.classList.toggle("active", c.getAttribute("data-std-filter") === "all");
        });
        applyStdFilter();
      }
    });
  });
})();
