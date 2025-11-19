/** Desarrollado por ICC Luis Morales García para Lerco Solutions **/
/** Modernizado para UX de rastreo con UI nueva y compatibilidad con UI original **/

// =================== CONFIG ===================
const API_URL = "https://pexpress.obsidian-sec.com/v1/paquete/rastreo"; // tu endpoint
const STORAGE_KEY = "px_last_folio";

const STATUS_META = {
  1: { label: "Cancelado", badge: "badge-danger", icon: svg("x") },
  2: { label: "Documentado", badge: "badge-secondary", icon: svg("doc") },
  10: { label: "Sucursal (USA)", badge: "badge-info", icon: svg("office") },
  20: { label: "Transcurso (MX)", badge: "badge-ink", icon: svg("truck") },
  30: { label: "Bodega (MX)", badge: "badge-brand", icon: svg("warehouse") },
  40: { label: "Reparto", badge: "badge-ink", icon: svg("route") },
  50: { label: "Reenvío", badge: "badge-dark", icon: svg("refresh") },
  55: { label: "En sucursal", badge: "badge-info", icon: svg("office") },
  60: { label: "Entregado", badge: "badge-success", icon: svg("check") },
  45: { label: "Paquetería externa", badge: "badge-info", icon: svg("box") },
};

function svg(kind) {
  const common =
    'width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"';

  switch (kind) {
    case "check": // Entregado
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    case "x": // Cancelado
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    case "truck": // Transcurso
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>`;
    case "warehouse": // Bodega
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-6 9 6v10H3z"></path><path d="M7 20v-6h10v6"></path></svg>`;
    case "doc": // Documentado
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>`;
    case "office": // Sucursal
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="18"></rect><rect x="13" y="8" width="8" height="13"></rect></svg>`;
    case "route": // Reparto
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>`;
    case "refresh": // Reenvío
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10M1 14l5.36 4.36A9 9 0 0 0 20.49 15"></path></svg>`;
    case "box": // Paquetería Externa
      return `<svg ${common} stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8l-9-5-9 5v8l9 5 9-5z"></path></svg>`;
    default:
      return "";
  }
}

function stripBOM(s) {
  return typeof s === "string" ? s.replace(/^\uFEFF/, "") : s;
}
function isLikelyXML(s) {
  return /^\s*<\?xml/i.test(s) || /^\s*<response[\s>]/i.test(s);
}
function parseXMLStrict(raw) {
  const txt = stripBOM(raw).trim();
  try {
    const doc = new window.DOMParser().parseFromString(txt, "text/xml");
    const pe = doc.getElementsByTagName("parsererror");
    if (pe && pe.length) return null;
    return doc;
  } catch {
    return null;
  }
}

// =================== HELPERS DE UI ===================
function setLoading(isLoading) {
  const $search = $("#searchBtn, #myBtn");
  const $clear = $("#clearBtn");
  $("#loadingSpinner").toggleClass("d-none", !isLoading);
  $search.prop("disabled", isLoading);
  $clear.prop("disabled", isLoading);
  const $tbody = $("#resultsBody");
  const $wrap = $("#resultsWrapper");
  if (isLoading && $tbody.length) {
    $tbody.html(`
      <tr><td colspan="4" class="text-center">
        <div class="spinner-border spinner-border-sm mr-1" role="status"></div>
        Buscando eventos…
      </td></tr>
    `);
    $wrap.removeClass("d-none");
  }
}

function showAlert(msg, type = "danger") {
  const $box = $("#alertBox");
  if ($box.length) {
    $box
      .removeClass("d-none alert-danger alert-warning alert-success")
      .addClass("alert-" + type)
      .text(msg);
  } else {
    alert(msg);
  }
}
function hideAlert() {
  const $box = $("#alertBox");
  if ($box.length) $box.addClass("d-none").text("");
}
function clearResults() {
  $("#resultsBody").empty();
  $("#resultsWrapper").addClass("d-none");
  $("#noRes,#trackId,#lastUpdated").text("");
  $("#cardsList,#packagesArea").remove();
  const resOld = document.querySelector("#res");
  const noResOld = document.querySelector("#no-res");
  const idRastreoOld = document.querySelector("#id-rastreo");
  if (resOld) resOld.innerHTML = "";
  if (noResOld) noResOld.innerHTML = "";
  if (idRastreoOld) idRastreoOld.innerHTML = "";
}

function clearAll() {
  hideAlert();
  clearResults();
  $("#folioInput, #myInput").val("").focus();
}

function normalizeFromXML(xmlDoc) {
  const $xml = $(xmlDoc);
  const groups = {};

  const $response = $xml.find("response").first();
  const origen = $response.find("sucursal_emisor").text() || "N/A";
  const remitente = $response.find("cliente_emisor").text() || "N/A";
  const destino = $response.find("sucursal_receptor").text() || "N/A";
  const destinatario = $response.find("cliente_receptor").text() || "N/A";

  $xml.find("response > data > item > item > item").each(function () {
    const $n = $(this);
    const $paquete = $n.parent();

    const tipoEntrega = $paquete.find("tipo_entrega").text() || "N/A";
    const firmaUrl = $paquete.find("firma_url").text() || "";

    const mov = {
      id: +($n.find("id").text() || 0),
      created_at: +($n.find("created_at").text() || 0),
      tipo_envio: +($n.find("tipo_envio").text() || 0),
      tipo_movimiento: +($n.find("tipo_movimiento").text() || 0),
      tracked: $n.find("tracked").text() || "-",
      bodega_descarga_text:
        $n.find("sucursal_descarga_text").text() ||
        $n.find("bodega_descarga_text").text() ||
        "",
      paqueteria: $n.find("paqueteria").text() || "",
      paqueteria_no_guia: $n.find("paqueteria_no_guia").text() || "",
      paquete_id: +($n.find("paquete_id").text() || 0),
    };
    const key = mov.tracked || "PK-" + mov.paquete_id;
    if (!groups[key])
      groups[key] = {
        tracked: key,
        paquete_id: mov.paquete_id,
        movimientos: [],
        origen: origen,
        destino: destino,
        tipo_entrega: tipoEntrega,
        remitente: remitente,
        destinatario: destinatario,
        firma_url: firmaUrl,
      };
    groups[key].movimientos.push(mov);
  });
  return Object.values(groups)
    .map((p) => {
      p.movimientos.sort((a, b) => b.created_at - a.created_at);
      return p;
    })
    .sort(
      (a, b) =>
        (b.movimientos[0]?.created_at || 0) -
        (a.movimientos[0]?.created_at || 0)
    );
}

function normalizeFromJSON(envio) {
  const groups = {};

  const origen = envio.sucursal_emisor || "N/A";
  const remitente = envio.cliente_emisor || "N/A";
  const destino = envio.sucursal_receptor || "N/A";
  const destinatario = envio.cliente_receptor || "N/A";

  for (const item of envio.data)
    for (const item2 of item) {
      const tipoEntrega = item2.tipo_entrega || "N/A";
      const firmaUrl = item2.firma_url || "";

      for (const e of item2) {
        const mov = {
          id: e.id,
          created_at: +(e.created_at || 0),
          tipo_envio: +(e.tipo_envio || 0),
          tipo_movimiento: +(e.tipo_movimiento || 0),
          tracked: e.tracked || "-",
          bodega_descarga_text:
            e.bodega_descarga_text || e.sucursal_descarga_text || "",
          paqueteria: e.paqueteria || "",
          paqueteria_no_guia: e.paqueteria_no_guia || "",
          paquete_id: e.paquete_id || 0,
        };
        const key = mov.tracked || "PK-" + mov.paquete_id;
        if (!groups[key])
          groups[key] = {
            tracked: key,
            paquete_id: mov.paquete_id,
            movimientos: [],
            origen: origen,
            destino: destino,
            tipo_entrega: tipoEntrega,
            remitente: remitente,
            destinatario: destinatario,
            firma_url: firmaUrl,
          };
        groups[key].movimientos.push(mov);
      }
    }
  return Object.values(groups)
    .map((p) => {
      p.movimientos.sort((a, b) => b.created_at - a.created_at);
      return p;
    })
    .sort(
      (a, b) =>
        (b.movimientos[0]?.created_at || 0) -
        (a.movimientos[0]?.created_at || 0)
    );
}

function setFooterTimeNow() {
  const now =
    typeof moment !== "undefined"
      ? moment().format("DD/MMM/YYYY HH:mm")
      : new Date().toLocaleString();
  $("#lastUpdated").text(`Última actualización: ${now}`);
}

// =================== UTILS ===================
function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

// =================== RENDER ===================
function renderItemsFromNested(packages, folio) {
  // Encabezados
  if ($("#trackId").length) {
    $("#trackId").html(
      `Folio: <span class="text-monospace">${folio}</span>
       <button id="copyFolio" class="btn btn-link btn-sm p-0 ml-2">Copiar</button>`
    );
    $("#copyFolio")
      .off("click")
      .on("click", async () => {
        try {
          await navigator.clipboard.writeText(folio);
          showAlert("Folio copiado.", "success");
          setTimeout(hideAlert, 1200);
        } catch {}
      });
  }
  const idRastreoOld = document.querySelector("#id-rastreo");
  if (idRastreoOld) {
    idRastreoOld.innerHTML = `
      <button type="button" class="btn btn-seaexpress py-2" onClick="clearAll()">Buscar otro paquete</button>
      <h4 class="text-center font-weight-bold py-3">Resultados para el número de guía ${folio}</h4>`;
  }

  // Limpieza
  $("#resultsWrapper").addClass("d-none");
  $("#resultsBody").empty();
  $("#cardsList,#packagesArea").remove();

  if (!packages || !packages.length) {
    $("#noRes").text("No se encontraron eventos para este folio.");
    return;
  }

  const $area = $(`
    <div id="packagesArea" class="mt-3">
      <div class="mb-2">
        <div class="small text-muted">Paquetes: <b>${packages.length}</b></div>
      </div>
      <div id="packagesStrip" 
           style="display: grid; grid-template-columns: repeat(auto-fit, minmax(450px, 1fr)); gap: 16px;">
      </div>
    </div>
  `);

  if ($("#resultsWrapper").length) {
    $("#resultsWrapper").after($area);
  } else {
    $(".container").first().append($area);
  }

  const $strip = $("#packagesStrip");

  packages.forEach((pkg, index) => {
    const last = pkg.movimientos[0] || {};

    let meta = STATUS_META[last.tipo_movimiento];
    let isCancelled = false;

    if (last.tipo_movimiento === 1 || !meta) {
      isCancelled = true;
      meta = STATUS_META[1];
    }

    const envioTxt =
      last.tipo_envio === 30 ? "MEX" : last.tipo_envio === 10 ? "TIERRA" : "-";
    const total = pkg.movimientos.length;

    // --- LÓGICA DE ETAPAS ---
    let currentStage = 0;
    let statusClass = "status-reparto"; // Default

    let lastValidMovement = last;

    if (isCancelled) {
      statusClass = "status-cancelled";
      if (pkg.movimientos.length > 1) {
        lastValidMovement = pkg.movimientos[1];
      } else {
        lastValidMovement = { tipo_movimiento: 0 };
      }
    } else if (last.tipo_movimiento === 60) {
      statusClass = "status-delivered";
    }

    const validStatus = lastValidMovement.tipo_movimiento;

    if ([2].includes(validStatus)) {
      currentStage = 1; // Documentado
    } else if ([10, 20].includes(validStatus)) {
      currentStage = 2; // Transcurso MX
    } else if ([30].includes(validStatus)) {
      currentStage = 3; // En bodega Puebla
    } else if ([40, 45, 55, 50].includes(validStatus)) {
      currentStage = 4; // Reparto/Disponible
    } else if ([60].includes(validStatus)) {
      currentStage = 5; // Entregado
    }

    if (isCancelled && currentStage >= 5) {
      currentStage = 4;
    }

    const active1 = currentStage >= 1 ? "active" : "";
    const active2 = currentStage >= 2 ? "active" : "";
    const active3 = currentStage >= 3 ? "active" : "";
    const active4 = currentStage >= 4 ? "active" : "";
    const active5 = currentStage >= 5 ? "active" : "";

    const base_svg_class = 'class="stepped-progress-icon"';
    const svg_cancelled = svg("x").replace("<svg", `<svg ${base_svg_class}`);

    let icon1 = svg("doc").replace("<svg", `<svg ${base_svg_class}`);
    let icon2 = svg("truck").replace("<svg", `<svg ${base_svg_class}`);
    let icon3 = svg("warehouse").replace("<svg", `<svg ${base_svg_class}`);
    let icon4 = svg("route").replace("<svg", `<svg ${base_svg_class}`);
    let icon5 = svg("check").replace("<svg", `<svg ${base_svg_class}`);

    if (isCancelled) {
      if (currentStage === 1) icon1 = svg_cancelled;
      if (currentStage === 2) icon2 = svg_cancelled;
      if (currentStage === 3) icon3 = svg_cancelled;
      if (currentStage === 4) icon4 = svg_cancelled;
      if (currentStage === 5) icon5 = svg_cancelled;
    }

    const final_active_class = isCancelled ? "" : active5;

    // --- TEXTOS ACTUALIZADOS SEGÚN INSTRUCCIÓN DE GUTI ---
    const progressBarHtml = `
      <div class="stepped-progress ${statusClass}" style="margin-top: 20px;">
        <div class="stepped-progress-item ${active1}">
          <div class="stepped-progress-icon-container">
            ${icon1}
          </div>
          <div class="stepped-progress-dot"></div>
          <small>Documentado</small>
        </div>
        <div class="stepped-progress-item ${active2}">
          <div class="stepped-progress-icon-container">
            <div class="stepped-progress-line"></div> ${icon2}
          </div>
          <div class="stepped-progress-dot"></div>
          <small>Transcurso MX</small>
        </div>
        <div class="stepped-progress-item ${active3}">
          <div class="stepped-progress-icon-container">
            <div class="stepped-progress-line"></div> ${icon3}
          </div>
          <div class="stepped-progress-dot"></div>
          <small>En bodega Puebla</small>
        </div>
        <div class="stepped-progress-item ${active4}">
          <div class="stepped-progress-icon-container">
            <div class="stepped-progress-line"></div> ${icon4}
          </div>
          <div class="stepped-progress-dot"></div>
          <small>Reparto/Disponible en sucursal</small>
        </div>
        <div class="stepped-progress-item ${final_active_class}"> <div class="stepped-progress-icon-container">
            <div class="stepped-progress-line"></div> ${icon5}
          </div>
          <div class="stepped-progress-dot"></div>
          <small>Entregado</small>
        </div>
      </div>
    `;
    // --- FIN DE CAMBIOS EN BARRA ---

    const maxShow = 2;
    const buildLi = (ev) => {
      const ms = (ev.created_at || 0) * 1000;
      const fechaHora =
        typeof moment !== "undefined" && moment(ms).isValid()
          ? moment(ms).format("DD/MM/YYYY HH:mm")
          : new Date(ms).toLocaleString([], {
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });

      const sMeta = STATUS_META[ev.tipo_movimiento] || STATUS_META[1];

      const extra =
        ev.tipo_movimiento === 45
          ? ` · <b>Paquetería:</b> ${ev.paqueteria || "-"} · <b>Guía:</b> ${
              ev.paqueteria_no_guia || "-"
            }`
          : "";
      const bodega = ev.bodega_descarga_text
        ? ` · <b>Sucursal/Bodega:</b> ${ev.bodega_descarga_text}`
        : "";
      return `<li class="mb-2">
        <span class="badge ${sMeta.badge} mr-1">${sMeta.label}</span>
  <small class="text-muted">${fechaHora}</small>${bodega}${extra}
      </li>`;
    };

    const firstLis = pkg.movimientos.slice(0, maxShow).map(buildLi).join("");
    const allLis = pkg.movimientos.map(buildLi).join("");
    const showVerTodos = total > maxShow;

    const $card = $(`
      <div class="card shadow-sm" style="border-radius:16px; box-shadow:0 4px 18px rgba(0,0,0,.07); overflow: hidden;">
        <div class="card-body" style="padding: 0;"> 
    
    <div class="d-flex justify-content-between align-items-center" style="background-color: var(--brand); color: #fff; padding: 1rem 1.25rem;">
            <div>
              <div class="font-weight-bold text-monospace" style="color: #fff; font-size: 1.1rem;">${
                pkg.tracked
              }</div>
              <small style="color: rgba(255,255,255,0.75);">Movimientos: ${total} · Tipo envío: ${envioTxt}</small>
            </div>
            <div class="text-right">
              <span class="mr-1" style="color: #fff;">${meta.icon}</span>
              <span class="badge" style="background-color: #fff; color: var(--brand);">${
                meta.label
              }</span>
            </div>
          </div>
    <div style="padding: 0 1.25rem 1.25rem 1.25rem;">
            ${progressBarHtml}
            <ul class="list-unstyled mb-0 pkg-list">${firstLis}</ul>
            
            <div class="mt-2 d-flex justify-content-between">
              <div>
                ${
                  showVerTodos
                    ? `<button class="btn btn-link btn-sm p-0 pkg-expand" style="color: var(--brand);">Ver todos</button>`
                    : `<span></span>`
                }
              </div>
              <div>
                <button class="btn btn-link btn-sm p-0 pkg-details-btn" data-pkg-index="${index}" style="color: var(--brand);">Detalles</button>
              </div>
            </div>
            </div>

        </div>
      </div>
    `);

    if (showVerTodos) {
      $card.find(".pkg-expand").on("click", function () {
        const $ul = $card.find(".pkg-list");
        if ($(this).data("expanded")) {
          $ul.html(firstLis);
          $(this).text("Ver todos").data("expanded", false);
        } else {
          $ul.html(allLis);
          $(this).text("Ver menos").data("expanded", true);
        }
      });
    }

    $strip.append($card);
  });

  // --- LÓGICA DEL MODAL ---
  $strip
    .off("click", ".pkg-details-btn")
    .on("click", ".pkg-details-btn", function () {
      const pkgIndex = $(this).data("pkg-index");
      const pkg = packages[pkgIndex];

      if (!pkg) {
        alert("Error: No se encontró el paquete.");
        return;
      }

      const last = pkg.movimientos[0] || {};
      const isDelivered = last.tipo_movimiento === 60;

      let signatureButtonHtml = "";

      if (isDelivered) {
        const isDisabled = !pkg.firma_url;
        const btnClass = "btn-brand";
        const btnText = isDisabled
          ? "Firma (Aún no disponible)"
          : "Ver Firma de Entregado";

        signatureButtonHtml = `
        <div class="modal-detail-group">
          <strong>Firma de Entregado:</strong>
          <a href="${pkg.firma_url || "#"}" 
             class="btn ${btnClass} btn-sm mt-2" 
             ${isDisabled ? 'disabled aria-disabled="true"' : 'target="_blank"'}
             style="${isDisabled ? "opacity: 0.65;" : ""}"
          >
            ${btnText}
          </a>
        </div>
      `;
      } else {
        signatureButtonHtml = `
        <div class="modal-detail-group">
          <strong>Firma de Entregado:</strong>
          <a href="#" 
             class="btn btn-brand btn-sm mt-2" disabled aria-disabled="true"
             style="opacity: 0.65;" onclick="return false;"
          >
            Firma (Pendiente de entrega)
          </a>
        </div>
      `;
      }

      const detailsHtml = `
        <div style="background-color: #fff; border-left: 4px solid var(--brand); padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); margin-bottom: 1.5rem;">
          <div class="modal-detail-group">
            <strong>Remitente:</strong>
            <span>${pkg.remitente}</span>
          </div>
          <div class="modal-detail-group mb-0">
            <strong>Destinatario:</strong>
            <span>${pkg.destinatario}</span>
          </div>
        </div>

        <div style="background-color: #fff; border-left: 4px solid var(--brand); padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
          <div class="modal-detail-group">
            <strong>Sucursal Emisor:</strong>
            <span>${pkg.origen}</span>
          </div>
          <div class="modal-detail-group mb-0">
            <strong>Sucursal Receptora:</strong>
            <span>${pkg.destino}</span>
          </div>
        </div>
        
        <hr> 

        <div style="background-color: #fff; border-left: 4px solid var(--brand); padding: 1.5rem; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); text-align: center;">
          ${signatureButtonHtml} 
        </div>
      `;

      $("#detailsModal .modal-title").text(
        "Detalles del Paquete: " + pkg.tracked
      );
      $("#detailsModal .modal-body").html(detailsHtml);
      $("#detailsModal").modal("show");
    });

  setFooterTimeNow();
  $("#noRes").text(`Se encontraron ${packages.length} paquete(s).`);
}

// =================== CONSULTA ===================
function obtenerTracking(folio) {
  clearResults();
  hideAlert();
  setLoading(true);
  try {
    localStorage.setItem(STORAGE_KEY, folio);
  } catch {}

  $.ajax({
    url: API_URL,
    method: "GET",
    data: { folio },
    dataType: "text",
    headers: {
      Accept:
        "application/xml, text/xml;q=0.9, application/json;q=0.5, */*;q=0.1",
    },
    timeout: 20000,
  })
    .done(function (raw, _status, xhr) {
      try {
        const body = stripBOM(raw || "");
        const ct =
          (xhr &&
            xhr.getResponseHeader &&
            xhr.getResponseHeader("content-type")) ||
          "";

        if (/^\s*<!doctype html|^\s*<html/i.test(body)) {
          showAlert(
            "El servicio respondió HTML (posible proxy/WAF). Revisa CORS o usa un proxy /api.",
            "danger"
          );
          return;
        }

        const looksXML = /\bxml\b/i.test(ct) || isLikelyXML(body);
        if (looksXML) {
          const doc = parseXMLStrict(body);
          if (!doc) {
            showAlert("El servicio devolvió XML mal formado.", "danger");
            return;
          }
          const packages = normalizeFromXML(doc);
          if (!packages.length) {
            $("#noRes").text("No se encontraron eventos para este folio.");
            return;
          }
          renderItemsFromNested(packages, folio);
          return;
        }

        let envio;
        try {
          envio = JSON.parse(body);
        } catch {
          envio = null;
        }
        if (envio) {
          if (typeof envio.data === "string") {
            if (
              envio.data.toLowerCase().includes("cancelado") ||
              envio.data.includes("no se encontro")
            ) {
              $("#noRes").text(envio.data);
              const nr = document.querySelector("#no-res");
              if (nr) {
                nr.innerHTML = `<h4 class="text-center font-weight-bold">${envio.data}</h4>
                  <button type="button" class="btn btn-seaexpress py-2" onClick="clearAll()">Buscar otro paquete</button>`;
              }
              return;
            }
          }

          if (typeof envio.data === "undefined") {
            showAlert("Respuesta vacía del servidor.", "warning");
            return;
          }
          const packages = normalizeFromJSON(envio);
          if (!packages.length) {
            $("#noRes").text("No se encontraron eventos para este folio.");
            return;
          }
          renderItemsFromNested(packages, folio);
          return;
        }

        showAlert(
          "Respuesta no válida del servicio (ni XML ni JSON).",
          "danger"
        );
      } catch (e) {
        console.error(e);
        showAlert("Respuesta no válida del servicio.", "danger");
      }
    })
    .fail(function (err) {
      console.error("Error de consulta:", err);
      let msg =
        "No fue posible completar la consulta. Verifica el folio o intenta más tarde.";
      if (err && err.status === 0)
        msg =
          "No se pudo contactar el servicio (posible CORS/red). Si el API está en otro dominio, usa un proxy /api.";
      else if (err && err.statusText) msg = err.statusText;
      showAlert(msg, "danger");
    })
    .always(function () {
      setLoading(false);
    });
}

// =================== BINDINGS ===================
$(document).ready(function () {
  if (typeof moment !== "undefined") moment.locale("es");

  $("#myBtn, #searchBtn").on("click", function (e) {
    e.preventDefault();
    const folio = (
      $.trim($("#myInput").val()) ||
      $.trim($("#folioInput").val()) ||
      ""
    ).trim();
    if (!folio) {
      showAlert("¡El campo de búsqueda no puede quedar vacío!", "warning");
      $("#folioInput, #myInput").first().focus();
      return;
    }
    obtenerTracking(folio);
  });
  $("#myInput, #folioInput").on("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      $("#searchBtn, #myBtn").first().trigger("click");
    }
  });

  $("#clearBtn").on("click", function () {
    clearAll();
  });

  const qp = getQueryParam("folio");
  if (qp) {
    $("#folioInput, #myInput").val(qp);
    $("#searchBtn, #myBtn").first().trigger("click");
    return;
  }

  try {
    const last = localStorage.getItem(STORAGE_KEY);
    if (last) $("#folioInput, #myInput").val(last);
  } catch {}
});
