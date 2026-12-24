/* ================================================================
   ملف إنجاز المعلم الطالب – أحمد صبحي صادق مصطفى
   Lightweight vanilla JS: Search, Filters, Modal Viewer, Mobile Nav
   ================================================================ */

(function () {
  "use strict";

  const CAT_LABELS = {
    essays: "المقالات النقدية والتأملية",
    content: "تحليل المحتوى",
    c1_tasks: "مهمات المساق الأول",
    cases: "دراسات الحالة – المساق 1",
    plans: "خطط الدروس",
    digital: "أدوات رقمية وأنشطة",
    std_decks: "عروض أدلة المعايير",
    c2_tasks: "مهمات المساق الثاني",
    inquiry: "البحث الاستقصائي والبوستر",
    assessment: "التقويم والاختبارات",
    observations: "التطور المهني والملاحظات",
    ethics: "تقييم الصديق الناقد",
    certificates: "الشهادات التدريبية",
    initiative: "مبادرات تربوية",
  };

  // ---------- Mobile Drawer ----------
  const navToggle = document.getElementById("navToggle");
  const navDrawer = document.getElementById("navDrawer");
  if (navToggle && navDrawer) {
    navToggle.addEventListener("click", () => {
      const open = navDrawer.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(open));
    });
    navDrawer.addEventListener("click", (e) => {
      if (e.target === navDrawer || e.target.tagName === "A") {
        navDrawer.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // ---------- Modal Preview Viewer ----------
  const modal = document.getElementById("previewModal");
  const modalTitle = document.getElementById("modalTitle");
  const modalBody = document.getElementById("modalBody");
  const modalOpenTab = document.getElementById("modalOpenTab");
  const modalDownload = document.getElementById("modalDownload");
  const modalFoot = document.getElementById("modalFoot");
  const modalClose = document.getElementById("modalClose");

  function openPreview({ title, url, downloadUrl, type, caption }) {
    modalTitle.textContent = title || "معاينة الدليل";
    modalOpenTab.href = url;
    modalDownload.href = downloadUrl || url;
    modalDownload.setAttribute("download", "");
    modalFoot.textContent = caption || "يمكنك فتح الملف في تبويب مستقل أو تنزيله للمراجعة على الهاتف أو الحاسوب.";

    modalBody.innerHTML = "";
    if (type === "image") {
      const img = document.createElement("img");
      img.src = url;
      img.alt = title || "";
      modalBody.appendChild(img);
    } else if (type === "pdf" || type === "html") {
      const frame = document.createElement("iframe");
      frame.src = url;
      frame.title = title || "معاينة المستند";
      frame.loading = "eager";
      modalBody.appendChild(frame);
    } else {
      const box = document.createElement("div");
      box.style.cssText = "padding:32px;text-align:center;background:#fff;border-radius:8px;max-width:460px;";
      box.innerHTML =
        '<p style="margin:0 0 14px;color:#162c4a;font-weight:700;">هذا الملف بصيغة قابلة للتنزيل</p>' +
        '<p style="margin:0 0 18px;color:#545e6a;font-size:0.9rem;">اضغط على زر التنزيل لفتح الملف بالبرنامج المناسب على جهازك.</p>' +
        '<a class="btn btn-primary" href="' + (downloadUrl || url) + '" download>تنزيل الملف</a>';
      modalBody.appendChild(box);
    }

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closePreview() {
    modal.classList.remove("open");
    modalBody.innerHTML = "";
    document.body.style.overflow = "";
  }

  if (modalClose) modalClose.addEventListener("click", closePreview);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closePreview();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal.classList.contains("open")) closePreview();
  });

  // Expose helper for inline gallery items
  window.openPortfolioPreview = openPreview;

  // Bind clickable zoomable figures (poster, charts, lab photos)
  document.querySelectorAll("[data-preview-img]").forEach((el) => {
    el.addEventListener("click", () => {
      openPreview({
        title: el.getAttribute("data-title") || "عرض الصورة",
        url: el.getAttribute("data-preview-img"),
        downloadUrl: el.getAttribute("data-download") || el.getAttribute("data-preview-img"),
        type: "image",
        caption: el.getAttribute("data-caption") || "",
      });
    });
  });

  document.querySelectorAll("[data-preview-url]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const url = el.getAttribute("data-preview-url");
      const ext = (url.split(".").pop() || "").toLowerCase();
      openPreview({
        title: el.getAttribute("data-title") || "معاينة الملف",
        url,
        downloadUrl: el.getAttribute("data-download") || url,
        type: ext === "html" ? "html" : ext === "pdf" ? "pdf" : "image",
        caption: el.getAttribute("data-caption") || "",
      });
    });
  });

  // ---------- Render Evidence Library ----------
  const items = window.PORTFOLIO_ITEMS || [];
  const grid = document.getElementById("evidenceGrid");
  const countEl = document.getElementById("resultsCount");
  const searchInput = document.getElementById("searchInput");
  const stdSelect = document.getElementById("stdSelect");
  const chipBtns = document.querySelectorAll("[data-filter]");

  let activeFilter = "all";
  let activeStd = "";
  let searchQuery = "";

  // Populate standard selector dynamically
  if (stdSelect) {
    const stdSet = new Set();
    items.forEach((it) => (it.stds || []).forEach((s) => stdSet.add(s)));
    Array.from(stdSet)
      .sort()
      .forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = "المعيار " + s;
        stdSelect.appendChild(opt);
      });
  }

  function matchesFilter(it) {
    if (activeFilter === "featured" && !it.featured) return false;
    else if (["knowledge", "practice", "ethics"].includes(activeFilter) && it.domain !== activeFilter) return false;
    else if (
      !["all", "featured", "knowledge", "practice", "ethics"].includes(activeFilter) &&
      it.cat !== activeFilter
    ) {
      return false;
    }

    if (activeStd && !(it.stds || []).includes(activeStd)) return false;

    if (searchQuery) {
      const hay = [it.title, it.desc, it.meta, CAT_LABELS[it.cat] || "", (it.stds || []).join(" ")]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderEvidence() {
    if (!grid) return;
    const filtered = items.filter(matchesFilter);
    countEl.textContent = `عرض ${filtered.length} من أصل ${items.length} عملاً ومرفقاً`;

    if (filtered.length === 0) {
      grid.innerHTML =
        '<div class="panel" style="grid-column:1/-1;text-align:center;color:#545e6a;">لا توجد نتائج مطابقة للبحث الحالي. جرّب مسح نص البحث أو اختيار «الكل».</div>';
      return;
    }

    grid.innerHTML = filtered
      .map((it) => {
        const canPreview = Boolean(it.preview);
        const stdHtml = (it.stds || [])
          .map((s) => `<button type="button" class="std-pill" data-std="${esc(s)}" title="تصفية حسب المعيار ${esc(s)}">${esc(s)}</button>`)
          .join("");
        const previewBtn = canPreview
          ? `<button type="button" class="btn btn-primary btn-sm" data-open-id="${esc(it.id)}">معاينة</button>`
          : "";
        return `
          <article class="ev-card${it.featured ? " featured" : ""}">
            <div class="ev-top">
              <span class="ev-cat">${esc(CAT_LABELS[it.cat] || it.cat)}</span>
              <span class="ev-ext">${esc(it.ext)} · ${it.sizeKB >= 1024 ? (it.sizeKB / 1024).toFixed(1) + " MB" : it.sizeKB + " KB"}</span>
            </div>
            <h3 class="ev-title">${esc(it.title)}</h3>
            <p class="ev-desc">${esc(it.desc)}</p>
            <div class="ev-meta">${esc(it.meta)}</div>
            ${stdHtml ? `<div class="ev-stds">${stdHtml}</div>` : ""}
            <div class="ev-actions">
              ${previewBtn}
              <a class="btn btn-outline btn-sm" href="${esc(it.file)}" download>تنزيل</a>
            </div>
          </article>
        `;
      })
      .join("");

    // Bind preview & standard buttons
    grid.querySelectorAll("[data-open-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const it = items.find((x) => x.id === btn.getAttribute("data-open-id"));
        if (!it) return;
        const pExt = (it.preview.split(".").pop() || "").toLowerCase();
        openPreview({
          title: it.title,
          url: it.preview,
          downloadUrl: it.file,
          type: pExt === "html" ? "html" : pExt === "pdf" ? "pdf" : "image",
          caption: `${CAT_LABELS[it.cat] || ""} · ${it.meta} · ${(it.stds || []).join("، ")}`,
        });
      });
    });

    grid.querySelectorAll("[data-std]").forEach((pill) => {
      pill.addEventListener("click", () => {
        const code = pill.getAttribute("data-std");
        activeStd = activeStd === code ? "" : code;
        if (stdSelect) stdSelect.value = activeStd;
        renderEvidence();
      });
    });
  }

  chipBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      chipBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.getAttribute("data-filter");
      renderEvidence();
    });
  });

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      renderEvidence();
    });
  }

  if (stdSelect) {
    stdSelect.addEventListener("change", () => {
      activeStd = stdSelect.value;
      renderEvidence();
    });
  }

  renderEvidence();

  // ---------- Render Standards Google Slides & Drive Matrix ----------
  const stdTableBody = document.getElementById("standardsMatrixBody");
  const pdLinks = window.PD_SLIDES_LINKS || [];
  if (stdTableBody) {
    stdTableBody.innerHTML = pdLinks
      .map(
        (row, idx) => `
      <tr>
        <td style="text-align:center;color:#545e6a;font-weight:600;">${idx + 1}</td>
        <td><span class="std-pill" style="cursor:default;">${esc(row.code)}</span></td>
        <td>${esc(row.title)}</td>
        <td style="text-align:center;">
          ${row.exp1 ? `<a class="btn btn-outline btn-sm" href="${esc(row.exp1)}" target="_blank" rel="noopener noreferrer">Slides ↗</a>` : '<span style="color:#9ca3af;">—</span>'}
        </td>
        <td style="text-align:center;">
          ${row.exp2 ? `<a class="btn btn-primary btn-sm" href="${esc(row.exp2)}" target="_blank" rel="noopener noreferrer">Drive ↗</a>` : '<span style="color:#9ca3af;">—</span>'}
        </td>
      </tr>
    `
      )
      .join("");
  }

  // ---------- Active Navigation Highlight on Scroll ----------
  const navLinks = document.querySelectorAll(".nav-desktop a[href^='#']");
  const sections = Array.from(navLinks)
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => observer.observe(s));
  }
})();
