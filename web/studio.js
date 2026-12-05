/* Standalone page bootstrap for web/studio.html (works both via app.py and directly from disk). */
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const isLocalFile = window.location.protocol === "file:";
  const atlasHref = isLocalFile ? "../docs/team-structures.html" : "team-structures.html";

  function banner(text = "", error = false) {
    const el = $("studio-banner");
    el.textContent = text;
    el.className = text ? (error ? "studio-banner error" : "studio-banner") : "";
  }

  function download(value, filename, mime = "application/json") {
    const content = typeof value === "string" ? value : JSON.stringify(value, null, 2) + "\n";
    const blob = new Blob([content], {type: mime});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.replace(/[^\w.-]+/g, "_");
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  function init() {
    const atlasLink = $("atlas-link");
    if (atlasLink) atlasLink.href = atlasHref;
    if (isLocalFile && $("workbench-link")) {
      $("workbench-link").hidden = true;
    }

    const studio = window.StudioUI.mount($("studio-mount"), {
      mode: "standalone",
      atlasHref,
      onDownloadJson: pack => {
        download(pack, pack.id + ".json", "application/json");
        banner(`Exported ${pack.id}.json — import it in the Browser Workbench or run with python3 run.py.`);
      },
      onDownloadMd: pack => {
        const md = window.StudioEngine.generateProtocolMarkdown(pack);
        download(md, pack.id + "-protocol.md", "text/markdown;charset=utf-8");
        banner(`Exported ${pack.id}-protocol.md summary.`);
      },
      onUse: isLocalFile ? null : async pack => {
        // Validate against local workbench before navigating if reachable
        const response = await fetch("api/validate", {
          method: "POST",
          cache: "no-store",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({pack})
        });
        if (!response.ok) {
          let errText = "The workbench rejected this study file.";
          try { const d = await response.json(); if (d.error) errText = d.error; } catch {}
          throw new Error(errText);
        }
        window.sessionStorage.setItem("studioPendingStudy", JSON.stringify(pack));
        window.location.href = "index.html";
      }
    });

    $("studio-import").addEventListener("click", () => $("studio-file").click());
    $("studio-file").addEventListener("change", async () => {
      const f = $("studio-file").files[0];
      if (!f) return;
      try {
        if (f.size > 950000) throw new Error("Choose a study file smaller than 950 KB.");
        const parsed = JSON.parse(await f.text());
        studio.load(parsed);
        banner(`Loaded "${parsed.title || f.name}" into the Studio.`);
      } catch (err) {
        banner(err.message || "Could not load that JSON file into the Studio.", true);
      } finally {
        $("studio-file").value = "";
      }
    });

    $("studio-reset").addEventListener("click", () => {
      studio.reset();
      banner("Reset to the starter careers-fair comparison.");
    });
  }

  init();
})();
