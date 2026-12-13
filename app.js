(() => {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  const ECO_META = {
    astra: { label: "GPT-6.3 Astra", short: "Astra 6.3", color: "#0f766e" },
    claude: { label: "Claude", short: "Claude", color: "#c2410c" },
    gemini: { label: "Gemini", short: "Gemini", color: "#1d4ed8" },
    multi_model: {
      label: "跨模型协同 (Opus+Astra+Neon)",
      short: "Opus+Astra+Neon",
      color: "#92400e",
    },
  };

  const PARADIGM_ZH = {
    code_driven: "代码驱动",
    pixel_diffusion_veo: "像素扩散 (Veo/Omni)",
    hybrid_multimodal: "混合多模态",
  };

  const MATURITY_ZH = {
    production_verified: "生产级验证",
    production_standard: "生产标准",
    academic_proven: "论文实证",
    empirical_deployment: "实战部署",
    open_source_standard: "开源标准",
    commercial_platform: "商用平台",
    documented_pattern: "已记录模式",
    cross_harness: "跨框架接入",
  };

  const REGIME_ZH = {
    one_shot: "单轮直出",
    persistent_mode: "持续模式",
    multi_agent_harness: "多智能体",
    unverified: "未标明",
    code_driven: "代码驱动",
    pixel_diffusion_veo: "像素扩散",
    hybrid_multimodal: "混合多模态",
  };

  const PROV_ZH = {
    VERBATIM: "逐字原文",
    VERBATIM_EXCERPT: "原文节选",
    OFFICIAL_TEMPLATE: "官方模板",
    DOCUMENTED_SUMMARY: "结构化摘要",
  };

  let appData = null;
  let scenarioMode = "pct";
  let toolingMode = "track_a";
  let activeShowcaseFilter = "all";

  function esc(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeHttpsUrl(url) {
    const u = String(url ?? "").trim();
    return u.startsWith("https://") ? u : "#";
  }

  function labelParadigm(key) {
    return PARADIGM_ZH[key] || key || "";
  }

  function labelMaturity(key) {
    return MATURITY_ZH[key] || key || "";
  }

  function labelRegime(key) {
    return REGIME_ZH[key] || key || "";
  }

  function labelProv(key) {
    return PROV_ZH[key] || key || "";
  }

  function svgEl(tag, attrs = {}, textContent = null) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (textContent !== null) {
      el.textContent = String(textContent);
    }
    return el;
  }

  function showTooltip(evt, html) {
    const tip = document.getElementById("chart-tooltip");
    if (!tip) return;
    tip.innerHTML = html;
    tip.hidden = false;
    const pad = 14;
    const x = Math.min(window.innerWidth - 315, Math.max(8, evt.clientX + pad));
    const y = Math.min(window.innerHeight - 130, Math.max(8, evt.clientY + pad));
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }

  function hideTooltip() {
    const tip = document.getElementById("chart-tooltip");
    if (tip) tip.hidden = true;
  }

  function renderKpis(stats, runnableCount) {
    const ta = stats.track_a_summary;
    const tb = stats.track_b_summary;
    const kpis = [
      {
        label: "可直接安装产品",
        value: String(runnableCount || 10),
        sub: "开源引擎 / 官方插件 / 跨 CLI MCP",
      },
      {
        label: "实测产品与管线",
        value: String(tb.pipeline_count),
        sub: `含 ${tb.curated_showcase_count} 套精选拆解 · 零学术论文`,
      },
      {
        label: "最新 34h X 案例",
        value: String(ta.followup_n),
        sub: `英 ${ta.language_breakdown.followup.EN} · 日 ${ta.language_breakdown.followup.JP} · 中 ${ta.language_breakdown.followup.CN}`,
      },
      {
        label: "首发日对比基线",
        value: String(ta.baseline_n),
        sub: "12-11 至 12-12 02:00 UTC 样本",
      },
      {
        label: "Gemini 提示词模板",
        value: String(tb.gemini_pattern_count),
        sub: `${tb.gemini_patterns_paradigm_breakdown.code_driven} 代码 · ${tb.gemini_patterns_paradigm_breakdown.pixel_diffusion_veo} Veo/Omni · ${tb.gemini_patterns_paradigm_breakdown.hybrid_multimodal} 混合`,
      },
    ];

    const wrap = document.getElementById("kpi-strip");
    wrap.innerHTML = kpis
      .map(
        (k) => `
      <div class="kpi-card">
        <div class="kpi-label">${esc(k.label)}</div>
        <div class="kpi-val">${esc(k.value)}</div>
        <div class="kpi-sub">${esc(k.sub)}</div>
      </div>`
      )
      .join("");
  }

  function renderScenarioChart(stats) {
    const rows = stats.track_a_summary.scenario_comparison;
    const wrap = document.getElementById("scenario-chart-wrap");
    const legend = document.getElementById("scenario-legend");
    wrap.innerHTML = "";

    const SCENARIO_SHORT = {
      S1: "交互 3D 沙盒",
      S2: "Blender 3D",
      S3: "自研渲染器",
      S4: "纯代码短片",
      S5: "音画重建 QA",
      S6: "UI 微交互",
      S7: "科普动画",
    };

    const W = 920;
    const H = 332;
    const margin = { top: 26, right: 24, bottom: 74, left: 48 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;

    const maxVal =
      scenarioMode === "pct"
        ? Math.max(40, ...rows.flatMap((r) => [r.baseline_pct, r.followup_pct]))
        : Math.max(55, ...rows.flatMap((r) => [r.baseline_count, r.followup_count]));

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": "首发基线与最新34小时S1-S7场景分布对比图",
    });

    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const y = margin.top + plotH - (val / maxVal) * plotH;
      svg.appendChild(
        svgEl("line", {
          x1: margin.left,
          x2: margin.left + plotW,
          y1: y,
          y2: y,
          stroke: "#e5e2d9",
          "stroke-dasharray": i === 0 ? "none" : "3 3",
        })
      );
      svg.appendChild(
        svgEl(
          "text",
          {
            x: margin.left - 8,
            y: y + 4,
            "text-anchor": "end",
            "font-size": "11",
            fill: "#626b7a",
            "font-family": "var(--mono)",
          },
          scenarioMode === "pct" ? `${Math.round(val)}%` : `${Math.round(val)}`
        )
      );
    }

    const groupW = plotW / rows.length;
    const barW = Math.min(34, groupW * 0.3);
    const gap = 6;

    rows.forEach((row, idx) => {
      const cx = margin.left + groupW * idx + groupW / 2;
      const baseVal = scenarioMode === "pct" ? row.baseline_pct : row.baseline_count;
      const fuVal = scenarioMode === "pct" ? row.followup_pct : row.followup_count;

      const baseH = (baseVal / maxVal) * plotH;
      const fuH = (fuVal / maxVal) * plotH;
      const baseY = margin.top + plotH - baseH;
      const fuY = margin.top + plotH - fuH;

      const g = svgEl("g", { class: "bar-group", tabindex: "0" });

      g.appendChild(
        svgEl("rect", {
          x: cx - barW - gap / 2,
          y: baseY,
          width: barW,
          height: Math.max(2, baseH),
          rx: 3,
          fill: "#9aa3b2",
        })
      );
      g.appendChild(
        svgEl("rect", {
          x: cx + gap / 2,
          y: fuY,
          width: barW,
          height: Math.max(2, fuH),
          rx: 3,
          fill: "#0f766e",
        })
      );

      g.appendChild(
        svgEl(
          "text",
          {
            x: cx - barW / 2 - gap / 2,
            y: baseY - 5,
            "text-anchor": "middle",
            "font-size": "10.5",
            fill: "#4b5563",
            "font-family": "var(--mono)",
          },
          scenarioMode === "pct" ? `${row.baseline_pct}%` : `${row.baseline_count}`
        )
      );
      g.appendChild(
        svgEl(
          "text",
          {
            x: cx + barW / 2 + gap / 2,
            y: fuY - 5,
            "text-anchor": "middle",
            "font-size": "10.5",
            "font-weight": "700",
            fill: "#0f766e",
            "font-family": "var(--mono)",
          },
          scenarioMode === "pct" ? `${row.followup_pct}%` : `${row.followup_count}`
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx,
            y: margin.top + plotH + 17,
            "text-anchor": "middle",
            "font-size": "12",
            "font-weight": "700",
            fill: "#131720",
            "font-family": "var(--mono)",
          },
          row.code
        )
      );

      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx,
            y: margin.top + plotH + 34,
            "text-anchor": "middle",
            "font-size": "11",
            fill: "#3b4252",
          },
          SCENARIO_SHORT[row.code] || ""
        )
      );

      const deltaSign = row.delta_pct_points > 0 ? "+" : "";
      const deltaColor =
        row.delta_pct_points > 0 ? "#0f766e" : row.delta_pct_points < 0 ? "#b91c1c" : "#626b7a";
      svg.appendChild(
        svgEl(
          "text",
          {
            x: cx,
            y: margin.top + plotH + 51,
            "text-anchor": "middle",
            "font-size": "10.5",
            "font-weight": "700",
            fill: deltaColor,
            "font-family": "var(--mono)",
          },
          `${deltaSign}${row.delta_pct_points.toFixed(1)} pp`
        )
      );

      const tipHtml = `
        <strong>${esc(row.code)}</strong>：${esc(row.label)}<br/>
        首发日基线：<strong>${row.baseline_count}</strong>（${row.baseline_pct}%）<br/>
        最新 34h 追踪：<strong>${row.followup_count}</strong>（${row.followup_pct}%）<br/>
        变化幅度：<strong>${deltaSign}${row.delta_pct_points.toFixed(1)} pp</strong>
      `;
      g.addEventListener("mousemove", (e) => showTooltip(e, tipHtml));
      g.addEventListener("mouseleave", hideTooltip);
      g.addEventListener("blur", hideTooltip);
      svg.appendChild(g);
    });

    wrap.appendChild(svg);
    legend.innerHTML = `
      <span class="legend-item"><span class="legend-swatch" style="background:#9aa3b2"></span>首发日基线（n=${stats.track_a_summary.baseline_n}）</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#0f766e"></span>最新 34h 追踪（n=${stats.track_a_summary.followup_n}）</span>
      <span class="legend-item">悬停柱状图可查看 S1–S7 完整分类说明</span>
    `;
  }

  function renderToolingChart(stats) {
    const wrap = document.getElementById("tooling-chart-wrap");
    const pillsWrap = document.getElementById("language-pills");
    wrap.innerHTML = "";

    const items =
      toolingMode === "track_a"
        ? stats.track_a_summary.top_tooling_counts.slice(0, 9)
        : stats.track_b_summary.tooling_frequency.slice(0, 9);

    const W = 540;
    const H = 290;
    const margin = { top: 14, right: 44, bottom: 18, left: 168 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;
    const maxCnt = Math.max(1, ...items.map((d) => d.count));
    const rowH = plotH / items.length;
    const barColor = toolingMode === "track_a" ? "#0f766e" : "#1d4ed8";

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": "高频工具链频次分布图",
    });

    items.forEach((d, idx) => {
      const y = margin.top + idx * rowH + 4;
      const h = Math.max(12, rowH - 9);
      const w = (d.count / maxCnt) * plotW;

      svg.appendChild(
        svgEl(
          "text",
          {
            x: margin.left - 8,
            y: y + h / 2 + 4,
            "text-anchor": "end",
            "font-size": "11.5",
            fill: "#262b35",
          },
          d.tool.length > 24 ? d.tool.slice(0, 22) + "…" : d.tool
        )
      );

      const rect = svgEl("rect", {
        x: margin.left,
        y,
        width: Math.max(4, w),
        height: h,
        rx: 3,
        fill: barColor,
      });

      rect.addEventListener("mousemove", (e) =>
        showTooltip(
          e,
          `<strong>${esc(d.tool)}</strong><br/>核验出现次数：<strong>${d.count}</strong>`
        )
      );
      rect.addEventListener("mouseleave", hideTooltip);
      svg.appendChild(rect);

      svg.appendChild(
        svgEl(
          "text",
          {
            x: margin.left + w + 6,
            y: y + h / 2 + 4,
            "font-size": "11",
            "font-weight": "700",
            fill: "#131720",
            "font-family": "var(--mono)",
          },
          String(d.count)
        )
      );
    });

    wrap.appendChild(svg);

    const lb = stats.track_a_summary.language_breakdown.followup;
    const reg = stats.track_a_summary.execution_regime_breakdown;
    const pipes = appData?.all_pipelines || [];
    const pb = {
      code_driven: pipes.filter((p) => p.generation_paradigm === "code_driven").length,
      hybrid_multimodal: pipes.filter((p) => p.generation_paradigm === "hybrid_multimodal").length,
      pixel_diffusion_veo: pipes.filter((p) => p.generation_paradigm === "pixel_diffusion_veo").length,
    };
    pillsWrap.innerHTML =
      toolingMode === "track_a"
        ? `
      <span class="mini-pill">语种：英 ${lb.EN} (59.5%)</span>
      <span class="mini-pill">日 ${lb.JP} (26.4%)</span>
      <span class="mini-pill">中 ${lb.CN} (14.2%)</span>
      <span class="mini-pill">模式：单轮 ${reg.one_shot} · 持续 ${reg.persistent_mode} · 多智能体 ${reg.multi_agent_harness}</span>
    `
        : `
      <span class="mini-pill">代码驱动：${pb.code_driven}</span>
      <span class="mini-pill">混合多模态：${pb.hybrid_multimodal}</span>
      <span class="mini-pill">像素扩散 (Veo/Omni)：${pb.pixel_diffusion_veo}</span>
    `;
  }

  function renderProductLandscapeChart(allPipelines) {
    const wrap = document.getElementById("product-landscape-chart-wrap");
    const legend = document.getElementById("product-landscape-legend");
    if (!wrap) return;
    wrap.innerHTML = "";

    const installableTiers = new Set(["oss_framework", "open_source_standard", "saas_embedded"]);
    const installableIds = new Set([
      "astra_hyperframes_launch",
      "claude_remotion_official_skills",
      "claude_hyperframes_4agent_team",
      "gemini_director_veo_ffmpeg_chain",
      "multi_riley_t3code_opus_gemini_codex",
      "multi_remotion_playbook_gemini_claude_codex",
      "multi_cc_codex_mcp_superpowers_bridge",
      "multi_m2m_canghe_cross_model_routing",
    ]);
    const ecoOrder = [
      { key: "astra", label: "GPT-6.3 Astra", color: "#0f766e", light: "#5eead4" },
      { key: "claude", label: "Claude (Opus/Fable)", color: "#c2410c", light: "#fdba74" },
      { key: "gemini", label: "Gemini (Neon/Veo)", color: "#1d4ed8", light: "#93c5fd" },
      { key: "multi_model", label: "跨模型协同", color: "#92400e", light: "#fcd34d" },
    ];

    const series = ecoOrder.map((e) => {
      const items = (allPipelines || []).filter((p) => p.ecosystem === e.key);
      const installable = items.filter(
        (p) => installableTiers.has(p.maturity_tier) || installableIds.has(p.pipeline_id)
      ).length;
      const workflows = items.length - installable;
      return { ...e, total: items.length, installable, workflows };
    });

    const maxVal = Math.max(10, ...series.map((s) => s.total));
    const W = 540;
    const H = 250;
    const margin = { top: 18, right: 64, bottom: 20, left: 150 };
    const plotW = W - margin.left - margin.right;
    const plotH = H - margin.top - margin.bottom;
    const rowH = plotH / series.length;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": "24套实测产品与实战管线按生态与落地形态分布图",
    });

    series.forEach((d, idx) => {
      const y = margin.top + idx * rowH + 8;
      const h = Math.max(20, rowH - 18);
      const wInst = (d.installable / maxVal) * plotW;
      const wWork = (d.workflows / maxVal) * plotW;

      svg.appendChild(
        svgEl(
          "text",
          {
            x: margin.left - 10,
            y: y + h / 2 + 4,
            "text-anchor": "end",
            "font-size": "12",
            "font-weight": "600",
            fill: "#262b35",
          },
          d.label
        )
      );

      const g = svgEl("g");
      if (d.installable > 0) {
        g.appendChild(
          svgEl("rect", {
            x: margin.left,
            y,
            width: Math.max(6, wInst),
            height: h,
            rx: 3,
            fill: d.color,
          })
        );
      }
      if (d.workflows > 0) {
        g.appendChild(
          svgEl("rect", {
            x: margin.left + wInst + (d.installable > 0 ? 3 : 0),
            y,
            width: Math.max(6, wWork),
            height: h,
            rx: 3,
            fill: d.light,
          })
        );
      }

      const tip = `<strong>${esc(d.label)}</strong>（共 ${d.total} 套）<br/>可安装开源工具/插件：<strong>${d.installable} 套</strong><br/>创作者/团队出片模板：<strong>${d.workflows} 套</strong>`;
      g.addEventListener("mousemove", (e) => showTooltip(e, tip));
      g.addEventListener("mouseleave", hideTooltip);
      svg.appendChild(g);

      svg.appendChild(
        svgEl(
          "text",
          {
            x: margin.left + wInst + wWork + 10,
            y: y + h / 2 + 4,
            "font-size": "11.5",
            "font-weight": "700",
            fill: "#131720",
            "font-family": "var(--mono)",
          },
          `${d.total} 套`
        )
      );
    });

    wrap.appendChild(svg);
    if (legend) {
      legend.innerHTML = `
        <span class="legend-item"><span class="legend-swatch" style="background:#0f766e"></span>深色段：可直接安装的开源产品 / 官方插件 / MCP</span>
        <span class="legend-item"><span class="legend-swatch" style="background:#5eead4"></span>浅色段：创作者实测可复用出片模板</span>
      `;
    }
  }

  function renderTables(stats, runnableProducts) {
    const gapTbody = document.querySelector("#gap-tracker-table tbody");
    if (gapTbody) {
      gapTbody.innerHTML = stats.track_a_summary.gap_tracker
        .map((g) => {
          const cls = g.followup_count > 0 ? "delta-pos" : "";
          const handles = g.sample_handles?.length ? g.sample_handles.join(", ") : "—";
          return `
          <tr>
            <td><code>${esc(g.tool)}</code></td>
            <td>${esc(g.baseline_status)}</td>
            <td class="mono ${cls}">${g.followup_count}</td>
            <td><span class="mono">${esc(handles)}</span><br/><small style="color:var(--muted)">${esc(g.notes)}</small></td>
          </tr>`;
        })
        .join("");
    }

    const prodTbody = document.querySelector("#runnable-products-table tbody");
    if (prodTbody) {
      prodTbody.innerHTML = (runnableProducts || [])
        .map(
          (item) => `
        <tr>
          <td><strong>${esc(item.name)}</strong><br/><small style="color:var(--muted)">${esc(item.kind)}</small></td>
          <td><span class="meta-badge">${esc(item.ecosystems)}</span></td>
          <td>${esc(item.what_it_ships)}</td>
          <td><small>${esc(item.quickstart)}</small></td>
          <td style="white-space:nowrap"><a class="source-link-btn" style="white-space:nowrap" href="${esc(safeHttpsUrl(item.url))}" target="_blank" rel="noopener noreferrer">打开仓库 &nearr;</a></td>
        </tr>`
        )
        .join("");
    }
  }

  function renderShowcaseFilters(curated) {
    const counts = { all: curated.length, astra: 0, claude: 0, gemini: 0, multi_model: 0 };
    curated.forEach((p) => {
      if (counts[p.ecosystem] !== undefined) counts[p.ecosystem] += 1;
    });

    const specs = [
      { key: "all", label: `全部 (${counts.all})` },
      { key: "astra", label: `GPT-6.3 Astra (${counts.astra})` },
      { key: "claude", label: `Claude (${counts.claude})` },
      { key: "gemini", label: `Gemini (${counts.gemini})` },
      { key: "multi_model", label: `跨模型协同 (Opus+Astra+Neon) (${counts.multi_model})` },
    ];

    const bar = document.getElementById("eco-filter-bar");
    bar.innerHTML = specs
      .map(
        (s) => `
      <button
        type="button"
        role="tab"
        aria-selected="${activeShowcaseFilter === s.key}"
        class="filter-pill ${activeShowcaseFilter === s.key ? "active" : ""}"
        data-eco="${esc(s.key)}"
      >${esc(s.label)}</button>`
      )
      .join("");

    bar.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeShowcaseFilter = btn.getAttribute("data-eco") || "all";
        renderShowcaseFilters(curated);
        renderShowcaseCards(curated);
      });
    });
  }

  function renderShowcaseCards(curated) {
    const grid = document.getElementById("showcase-grid");
    const totalEl = document.getElementById("showcase-total-label");
    if (totalEl) totalEl.textContent = String(curated.length);

    const visible =
      activeShowcaseFilter === "all"
        ? curated
        : curated.filter((p) => p.ecosystem === activeShowcaseFilter);

    grid.innerHTML = visible
      .map((p) => {
        const ecoInfo = ECO_META[p.ecosystem] || { label: p.ecosystem };
        const stagesHtml = (p.stages || [])
          .map(
            (st) => `
          <div class="stage-node">
            <div class="stage-step">阶段 ${esc(st.step)}</div>
            <div class="stage-name">${esc(st.name)}</div>
            <span class="stage-role">${esc(st.role)}</span>
            <p class="stage-mech">${esc(st.mechanism)}</p>
          </div>`
          )
          .join("");

        let handoffHtml = "";
        if (Array.isArray(p.role_handoff_map) && p.role_handoff_map.length > 0) {
          const modelsLine = (p.collaborating_models || [])
            .map((m) => `<span class="meta-badge">${esc(m)}</span>`)
            .join(" ");
          const rows = p.role_handoff_map
            .map(
              (h) => `
            <tr>
              <td class="mono">${esc(h.step)}</td>
              <td><strong>${esc(h.stage)}</strong></td>
              <td><code>${esc(h.model)}</code></td>
              <td>${esc(h.responsibility)}</td>
            </tr>`
            )
            .join("");
          handoffHtml = `
          <div class="handoff-box">
            <div class="handoff-box-head">
              <span>跨模型角色交接图谱</span>
              <div class="pill-wrap">${modelsLine}</div>
            </div>
            <div class="table-scroll">
              <table class="data-table">
                <thead>
                  <tr><th>#</th><th>阶段</th><th>负责模型</th><th>核心职责</th></tr>
                </thead>
                <tbody>${rows}</tbody>
              </table>
            </div>
          </div>`;
        }

        const promptsHtml = (p.prompt_templates || [])
          .map(
            (pt, idx) => `
          <details class="prompt-details" ${idx === 0 ? "open" : ""}>
            <summary class="prompt-summary">
              <span class="prompt-summary-left">
                <span>Prompt：${esc(pt.label)}</span>
                <span class="prov-tag">${esc(labelProv(pt.provenance))}</span>
              </span>
              <button type="button" class="copy-btn" data-copy-text="${esc(pt.text)}">复制</button>
            </summary>
            <div class="prompt-body">
              ${pt.zh_note ? `<div style="margin-bottom:8px;font-size:13px;color:var(--ink-2);background:var(--surface-alt);padding:6px 10px;border-radius:6px;"><strong>中文导读：</strong>${esc(pt.zh_note)}</div>` : ""}
              <pre class="prompt-pre">${esc(pt.text)}</pre>
            </div>
          </details>`
          )
          .join("");

        const pros = (p.metrics_and_tradeoffs?.pros || [])
          .map((x) => `<li>${esc(x)}</li>`)
          .join("");
        const cons = (p.metrics_and_tradeoffs?.cons || [])
          .map((x) => `<li>${esc(x)}</li>`)
          .join("");
        const sources = (p.source_urls || [])
          .map(
            (s) =>
              `<a class="source-link-btn" href="${esc(safeHttpsUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.label || "原文链接")} &nearr;</a>`
          )
          .join("");

        return `
        <article class="pipeline-card eco-${esc(p.ecosystem)}">
          <div class="pipeline-head">
            <div>
              <div class="pipeline-badges">
                <span class="eco-badge ${esc(p.ecosystem)}">${esc(ecoInfo.label)}</span>
                <span class="meta-badge">${esc(labelParadigm(p.generation_paradigm))}</span>
                <span class="meta-badge">${esc(labelMaturity(p.maturity_tier))}</span>
              </div>
              <h3 class="pipeline-title">${esc(p.title)}</h3>
              <div class="pipeline-author">${esc(p.author_or_org)} · <code>${esc(p.pipeline_id)}</code></div>
            </div>
            <div class="pipeline-telemetry">
              <div class="telemetry-chip"><strong>典型耗时</strong>${esc(p.metrics_and_tradeoffs?.typical_latency)}</div>
              <div class="telemetry-chip"><strong>典型成本</strong>${esc(p.metrics_and_tradeoffs?.typical_cost)}</div>
            </div>
          </div>

          <p class="pipeline-summary">${esc(p.summary)}</p>

          <div class="stages-flow">${stagesHtml}</div>
          ${handoffHtml}

          <div class="pill-group-row">
            <div class="pill-list-box">
              <div class="pill-list-label">工具链栈</div>
              <div class="pill-wrap">${(p.tooling_stack || []).map((t) => `<span class="tech-pill">${esc(t)}</span>`).join("")}</div>
            </div>
            <div class="pill-list-box">
              <div class="pill-list-label">质检与确定性门禁</div>
              <div class="pill-wrap">${(p.qa_and_determinism_mechanisms || []).map((q) => `<span class="tech-pill">${esc(q)}</span>`).join("")}</div>
            </div>
          </div>

          ${promptsHtml}

          <div class="tradeoffs-row">
            <div>
              <div class="pill-list-label" style="color:var(--positive)">核心优势</div>
              <ul class="tradeoff-list">${pros}</ul>
            </div>
            <div>
              <div class="pill-list-label" style="color:var(--negative)">约束与权衡</div>
              <ul class="tradeoff-list">${cons}</ul>
            </div>
          </div>

          <div class="source-links-row">
            <span class="pill-list-label" style="margin:0">已核验原文链接：</span>
            ${sources}
          </div>
        </article>`;
      })
      .join("");

    grid.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", (evt) => {
        evt.preventDefault();
        evt.stopPropagation();
        const text = btn.getAttribute("data-copy-text") || "";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        const orig = btn.textContent;
        btn.textContent = "已复制";
        setTimeout(() => {
          btn.textContent = orig;
        }, 1200);
      });
    });
  }

  function buildExplorerRows(data) {
    const rows = [];

    for (const c of data.followup_cases || []) {
      rows.push({
        dataset: "track_a",
        datasetLabel: "最新 X 案例",
        id: c.case_id,
        statusId: c.status_id,
        authorOrTitle: c.handle,
        category: c.scenario_code,
        categoryDisplay: c.scenario_code,
        categoryDetail: c.scenario_label,
        language: c.language,
        regime: c.execution_regime,
        regimeDisplay: labelRegime(c.execution_regime),
        tooling: c.tech_stack || [],
        summary: c.summary,
        timestamp: c.published_at_utc,
        url: c.source_url,
        searchBlob: [
          c.case_id,
          c.status_id,
          c.handle,
          c.scenario_code,
          c.scenario_label,
          c.language,
          c.execution_regime,
          labelRegime(c.execution_regime),
          ...(c.tech_stack || []),
          c.summary,
        ]
          .join(" ")
          .toLowerCase(),
      });
    }

    for (const p of data.all_pipelines || []) {
      const dsKey = `track_b_${p.ecosystem}`;
      rows.push({
        dataset: dsKey,
        datasetLabel: `成熟管线 (${ECO_META[p.ecosystem]?.short || p.ecosystem})`,
        id: p.pipeline_id,
        statusId: "",
        authorOrTitle: `${p.title} — ${p.author_or_org}`,
        category: p.generation_paradigm,
        categoryDisplay: labelParadigm(p.generation_paradigm),
        categoryDetail: labelMaturity(p.maturity_tier),
        language: "MULTI",
        regime: p.generation_paradigm,
        regimeDisplay: labelParadigm(p.generation_paradigm),
        tooling: p.tooling_stack || [],
        summary: p.summary,
        timestamp: "",
        url: p.primary_source_url,
        searchBlob: [
          p.pipeline_id,
          p.ecosystem,
          p.title,
          p.author_or_org,
          p.generation_paradigm,
          labelParadigm(p.generation_paradigm),
          ...(p.collaborating_models || []),
          ...(p.tooling_stack || []),
          p.summary,
        ]
          .join(" ")
          .toLowerCase(),
      });
    }

    for (const gp of data.gemini_patterns || []) {
      rows.push({
        dataset: "gemini_patterns",
        datasetLabel: "Gemini 提示词",
        id: gp.pattern_id,
        statusId: "",
        authorOrTitle: `${gp.title}（${gp.model_family}）`,
        category: gp.generation_paradigm,
        categoryDisplay: labelParadigm(gp.generation_paradigm),
        categoryDetail: labelProv(gp.prompt_provenance),
        language: "MULTI",
        regime: gp.generation_paradigm,
        regimeDisplay: labelParadigm(gp.generation_paradigm),
        tooling: gp.tooling_stack || [],
        summary: `${gp.strengths_and_failure_modes} ｜ Prompt：${gp.prompt_text.slice(0, 140)}…`,
        timestamp: "",
        url: gp.source_url,
        searchBlob: [
          gp.pattern_id,
          gp.title,
          gp.model_family,
          gp.generation_paradigm,
          labelParadigm(gp.generation_paradigm),
          ...(gp.tooling_stack || []),
          gp.prompt_text,
          gp.strengths_and_failure_modes,
        ]
          .join(" ")
          .toLowerCase(),
      });
    }

    return rows;
  }

  function renderExplorer(allRows) {
    const searchEl = document.getElementById("record-query-input");
    const dsEl = document.getElementById("filter-source-kind");
    const scEl = document.getElementById("filter-scenario");
    const langEl = document.getElementById("filter-language");
    const regEl = document.getElementById("filter-regime");
    const tbody = document.getElementById("record-tbody");
    const countLabel = document.getElementById("record-count-label");

    function applyFilters() {
      const q = (searchEl.value || "").trim().toLowerCase();
      const ds = dsEl.value;
      const sc = scEl.value;
      const lang = langEl.value;
      const reg = regEl.value;

      const filtered = allRows.filter((r) => {
        if (ds !== "all" && r.dataset !== ds) return false;
        if (sc !== "all" && r.category !== sc) return false;
        if (lang !== "all" && r.language !== lang) return false;
        if (reg !== "all" && r.regime !== reg) return false;
        if (q && !r.searchBlob.includes(q)) return false;
        return true;
      });

      countLabel.textContent = `当前显示 ${filtered.length} / ${allRows.length} 条已核验记录`;

      tbody.innerHTML = filtered
        .map(
          (r) => `
        <tr>
          <td>
            <span class="status-chip">${esc(r.datasetLabel)}</span><br/>
            <small class="mono">${esc(r.id)}</small>
            ${r.statusId ? `<br/><small class="mono" style="color:var(--muted)">${esc(r.statusId)}</small>` : ""}
          </td>
          <td><strong>${esc(r.authorOrTitle)}</strong>${r.timestamp ? `<br/><small class="mono" style="color:var(--muted)">${esc(r.timestamp)}</small>` : ""}</td>
          <td><code>${esc(r.categoryDisplay)}</code><br/><small style="color:var(--muted)">${esc(r.categoryDetail)}</small></td>
          <td><span class="mono">${esc(r.language)}</span><br/><small>${esc(r.regimeDisplay)}</small></td>
          <td><div class="pill-wrap">${r.tooling.slice(0, 5).map((t) => `<span class="tech-pill">${esc(t)}</span>`).join("")}</div></td>
          <td>${esc(r.summary)}</td>
          <td><a class="source-link-btn" href="${esc(safeHttpsUrl(r.url))}" target="_blank" rel="noopener noreferrer">查看原文 &nearr;</a></td>
        </tr>`
        )
        .join("");
    }

    [searchEl, dsEl, scEl, langEl, regEl].forEach((el) => {
      el.addEventListener("input", applyFilters);
      el.addEventListener("change", applyFilters);
    });

    document.getElementById("reset-query-btn").addEventListener("click", () => {
      searchEl.value = "";
      dsEl.value = "all";
      scEl.value = "all";
      langEl.value = "all";
      regEl.value = "all";
      applyFilters();
    });

    applyFilters();
  }

  function wireChartToggles(stats) {
    document.querySelectorAll("[data-chart-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        scenarioMode = btn.getAttribute("data-chart-mode") || "pct";
        document.querySelectorAll("[data-chart-mode]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        renderScenarioChart(stats);
      });
    });

    document.querySelectorAll("[data-tool-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toolingMode = btn.getAttribute("data-tool-mode") || "track_a";
        document.querySelectorAll("[data-tool-mode]").forEach((b) => {
          b.classList.toggle("active", b === btn);
        });
        renderToolingChart(stats);
      });
    });
  }

  async function init() {
    try {
      const resp = await fetch("./data.json", { cache: "no-store" });
      if (!resp.ok) {
        throw new Error(`加载 ./data.json 失败（HTTP ${resp.status}）`);
      }
      appData = await resp.json();
      const stats = appData.stats;
      const curated = appData.curated_pipelines || [];

      renderKpis(stats, (appData.runnable_products || []).length);
      renderScenarioChart(stats);
      renderToolingChart(stats);
      renderProductLandscapeChart(appData.all_pipelines || []);
      renderTables(stats, appData.runnable_products || []);
      wireChartToggles(stats);
      renderShowcaseFilters(curated);
      renderShowcaseCards(curated);
      renderExplorer(buildExplorerRows(appData));
    } catch (err) {
      const kpiStrip = document.getElementById("kpi-strip");
      if (kpiStrip) {
        kpiStrip.innerHTML = `<div class="kpi-card"><strong>数据加载失败</strong><p>${esc(err.message)}</p></div>`;
      }
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
