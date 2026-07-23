(function(){
  var root = document.getElementById("mz-root");
  if(!root) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- smoothed wheel scrolling (site-wide momentum feel, desktop only) ----
  // Touch scrolling is left native (OS already smooths it). Keyboard, scrollbar-drag
  // and touch scrolling stay native too — we only ease mouse-wheel/trackpad input,
  // and resync our internal target whenever a non-wheel scroll happens.
  if(!reduce && matchMedia("(pointer: fine)").matches){
    (function(){
      var current = window.scrollY;
      var target = window.scrollY;
      var ease = 0.11;
      var raf = null;
      var resyncTimer = null;

      function maxScroll(){
        return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      }
      function tick(){
        current += (target - current) * ease;
        if(Math.abs(target - current) < 0.5){
          current = target;
          window.scrollTo(0, current);
          raf = null;
          return;
        }
        window.scrollTo(0, current);
        raf = requestAnimationFrame(tick);
      }
      function onWheel(e){
        if(e.ctrlKey) return; // let pinch-zoom through untouched
        var dy = e.deltaY;
        if(e.deltaMode === 1) dy *= 18;
        else if(e.deltaMode === 2) dy *= window.innerHeight;
        e.preventDefault();
        target = Math.max(0, Math.min(maxScroll(), target + dy));
        if(!raf) raf = requestAnimationFrame(tick);
      }
      window.addEventListener("wheel", onWheel, { passive:false });
      // if scroll happened outside our own animation (keyboard, scrollbar, anchor jump),
      // resync target/current so the next wheel tick continues from the right place
      window.addEventListener("scroll", function(){
        if(raf) return;
        clearTimeout(resyncTimer);
        resyncTimer = setTimeout(function(){
          current = window.scrollY;
          target = window.scrollY;
        }, 60);
      }, { passive:true });
    })();
  }

  // ---- sticky nav background on scroll ----
  var nav = document.getElementById("mz-nav");
  function onNav(){
    if(!nav) return;
    if(window.scrollY > 40) nav.classList.add("mz-nav-scrolled");
    else nav.classList.remove("mz-nav-scrolled");
  }
  onNav();
  window.addEventListener("scroll", onNav, { passive:true });

  // ---- reveal on scroll ----
  var reveals = Array.prototype.slice.call(root.querySelectorAll("[data-reveal]"));
  reveals.forEach(function(el){
    if(reduce) return;
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    el.style.transition = "opacity .7s cubic-bezier(.22,.61,.36,1), transform .7s cubic-bezier(.22,.61,.36,1)";
    var d = el.getAttribute("data-reveal-delay");
    if(d) el.style.transitionDelay = d + "ms";
  });
  if(!reduce && "IntersectionObserver" in window){
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){
          e.target.style.opacity = "1";
          e.target.style.transform = "none";
          io.unobserve(e.target);
        }
      });
    }, { threshold:0.14, rootMargin:"0px 0px -8% 0px" });
    reveals.forEach(function(el){ io.observe(el); });
  }

  // ---- hero window rise ----
  var win = root.querySelector("[data-hero-window]");
  if(win && !reduce){ win.style.animation = "mzRise 1.1s cubic-bezier(.22,.61,.36,1) .15s both"; }

  // ---- scroll-linked headline brighten ----
  var texts = Array.prototype.slice.call(root.querySelectorAll("[data-scrolltext]"));
  function paintText(){
    var vh = window.innerHeight;
    texts.forEach(function(el){
      var r = el.getBoundingClientRect();
      var p = (vh*0.82 - r.top) / (vh*0.5);
      p = Math.max(0, Math.min(1, p));
      var pct = Math.round(p*100);
      el.style.backgroundImage = "linear-gradient(90deg,#EDF1F8 " + pct + "%,#2C3E58 " + Math.min(100, pct+14) + "%)";
      el.style.webkitBackgroundClip = "text";
      el.style.backgroundClip = "text";
      el.style.color = "transparent";
    });
  }
  if(texts.length){
    if(reduce){
      texts.forEach(function(el){ el.style.color = "#EDF1F8"; });
    } else {
      paintText();
      window.addEventListener("scroll", paintText, { passive:true });
      window.addEventListener("resize", paintText);
    }
  }

  // ---- digest data, sorting, filtering & search (product page only) ----
  var grid = document.getElementById("mz-grid");
  if(grid){
    var entries = [
      { id:"bnm-032-14", source:"BNM", code:"RH/PD 032-14", title:"Shariah Governance Policy Document — Amendment to §8.3", summary:"Clarifies minute-taking requirements for Shariah Committee deliberations on new digital-asset products, requiring documented dissent where applicable.", binds:"Islamic banks, licensed takaful operators", issued:"2026-07-08", effective:"2026-09-12", daysToEffective:61, shariah:true, type:"Policy amendment" },
      { id:"sc-gd-07", source:"SC", code:"GD/2026/07", title:"Guidelines on Digital Asset Custody", summary:"Sets minimum technical and governance standards for custodians of tokenised capital-market products, including cold-storage and key-recovery.", binds:"Recognised market operators, custodians", issued:"2026-07-11", effective:"2026-10-09", daysToEffective:90, shariah:false, type:"Guideline" },
      { id:"sc-ed-tcmp", source:"SC", code:"Exposure Draft", title:"Tokenised Capital Market Products — Consultation", summary:"Proposes a framework for tokenised sukuk and unit trusts, with a dedicated Shariah endorsement pathway for digital-asset issuances.", binds:"Prospective issuers, Shariah advisers", issued:"2026-07-05", effective:"2026-08-19", daysToEffective:14, shariah:true, type:"Consultation" },
      { id:"bnm-pn-19", source:"BNM", code:"PN-19/2026", title:"Practice Note on Shariah-Compliant Digital Assets", summary:"Extends Shariah screening criteria to digital assets held on-balance-sheet by Islamic banks, effective immediately for new acquisitions.", binds:"Islamic banks, Islamic banking windows", issued:"2026-07-14", effective:"2026-07-21", daysToEffective:7, shariah:true, type:"Practice note" },
      { id:"sc-cir-41", source:"SC", code:"Circular 41/2026", title:"Reporting Timeline Extension for P2P Financing Platforms", summary:"Pushes back the Q3 disclosure deadline for registered P2P operators by three weeks, citing the new reporting template.", binds:"Registered P2P financing operators", issued:"2026-07-02", effective:"2026-08-01", daysToEffective:17, shariah:false, type:"Circular" },
      { id:"bnm-sac-12", source:"BNM", code:"SAC 2026/12", title:"SAC Ruling on Wa'd in Structured Deposit Products", summary:"Confirms permissibility of unilateral wa'd in principal-protected structured deposits, subject to conditions on the reference asset.", binds:"Islamic banks offering structured deposits", issued:"2026-06-29", effective:"2026-06-29", daysToEffective:0, shariah:true, type:"SAC ruling" },
      { id:"sc-gd-lodge", source:"SC", code:"GD/2026/06", title:"Revised Lodge-and-Launch Framework for Wholesale Funds", summary:"Streamlines the lodgement process for wholesale fund launches, cutting the standard review window from 14 to 7 working days.", binds:"Fund management companies", issued:"2026-06-24", effective:"2026-07-24", daysToEffective:10, shariah:false, type:"Guideline" },
      { id:"bnm-rh-ttc", source:"BNM", code:"RH/TTC 004-3", title:"Takaful and Retakaful Tiering — Capital Treatment Update", summary:"Revises risk-based capital tiering for retakaful arrangements booked with non-resident retakaful operators, effective for the next reporting cycle.", binds:"Licensed takaful and retakaful operators", issued:"2026-06-20", effective:"2026-12-31", daysToEffective:170, shariah:true, type:"Policy amendment" }
    ];

    var fmtDate = function(iso){
      var d = new Date(iso + "T00:00:00");
      return d.toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" });
    };

    var urgency = function(days){
      if(days <= 0) return { label:"Effective now", color:"var(--terra)" };
      if(days <= 14) return { label:days + "d to comply", color:"var(--terra)" };
      if(days <= 30) return { label:days + "d to comply", color:"var(--signal-lite)" };
      return { label:days + "d to comply", color:"var(--t3)" };
    };

    var chips = Array.prototype.slice.call(root.querySelectorAll("#mz-chips [data-chip]"));
    var countEl = document.getElementById("mz-count");
    var emptyEl = document.getElementById("mz-empty");
    var search = document.getElementById("mz-search");
    var filter = "all";

    var setChip = function(active){
      chips.forEach(function(c){
        var on = c.getAttribute("data-chip") === active;
        c.style.border = "1px solid " + (on ? "var(--signal)" : "var(--line-2)");
        c.style.background = on ? "var(--signal)" : "transparent";
        c.style.color = on ? "#fff" : "var(--t2)";
        c.style.fontWeight = on ? "600" : "400";
      });
    };

    var cardHTML = function(e){
      var u = urgency(e.daysToEffective);
      var srcStyle = e.source === "BNM"
        ? "font-family:var(--mono);font-size:11px;padding:3px 8px;border-radius:5px;background:var(--signal-soft);color:var(--signal-lite);"
        : "font-family:var(--mono);font-size:11px;padding:3px 8px;border-radius:5px;background:rgba(62,174,141,.14);color:var(--teal);";
      var shariahBadge = e.shariah
        ? '<span style="font-family:var(--mono);font-size:11px;padding:3px 8px;border-radius:5px;background:rgba(62,174,141,.14);color:var(--teal);margin-left:auto;">Shariah</span>'
        : "";
      return '' +
        '<article class="mz-card" style="background:linear-gradient(180deg,#0F2439,#0A1828);border:1px solid var(--line);border-radius:14px;padding:24px;display:flex;flex-direction:column;animation:mzFadeUp .3s ease both;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;">' +
            '<span style="' + srcStyle + '">' + e.source + '</span>' +
            '<span style="font-family:var(--mono);font-size:11px;color:var(--t3);">' + e.code + '</span>' +
            shariahBadge +
          '</div>' +
          '<h3 style="font-family:var(--disp);font-size:18.5px;font-weight:500;line-height:1.3;margin:0 0 10px;">' + e.title + '</h3>' +
          '<p style="font-size:13.5px;color:var(--t2);margin:0 0 18px;flex-grow:1;">' + e.summary + '</p>' +
          '<div style="padding-top:14px;border-top:1px solid var(--line);display:flex;justify-content:space-between;font-family:var(--mono);font-size:11.5px;color:var(--t3);">' +
            '<span>Effective ' + fmtDate(e.effective) + '</span>' +
            '<span style="color:' + u.color + ';">' + u.label + '</span>' +
          '</div>' +
        '</article>';
    };

    var apply = function(){
      var q = ((search && search.value) || "").trim().toLowerCase();
      var visible = entries.filter(function(e){
        var ok = true;
        if(filter === "SC" || filter === "BNM") ok = e.source === filter;
        else if(filter === "shariah") ok = e.shariah;
        else if(filter === "urgent") ok = e.daysToEffective <= 30;
        if(ok && q) ok = (e.title + " " + e.summary + " " + e.code + " " + e.binds + " " + e.type).toLowerCase().indexOf(q) !== -1;
        return ok;
      }).sort(function(a, b){ return a.daysToEffective - b.daysToEffective; });

      grid.innerHTML = visible.map(cardHTML).join("");
      var total = entries.length;
      if(countEl) countEl.textContent = visible.length === total ? (total + " briefs in view") : (visible.length + " of " + total + " briefs");
      if(emptyEl) emptyEl.style.display = visible.length === 0 ? "block" : "none";
    };

    chips.forEach(function(c){
      c.addEventListener("click", function(){
        filter = c.getAttribute("data-chip");
        setChip(filter);
        apply();
      });
    });
    if(search) search.addEventListener("input", apply);
    apply();
  }

  // ---- FAQ accordion (contact page only) ----
  Array.prototype.slice.call(root.querySelectorAll(".mz-faq-item")).forEach(function(item){
    var btn = item.querySelector("button");
    var body = item.querySelector(".mz-faq-body");
    var ico = item.querySelector(".mz-faq-ico");
    if(!btn || !body) return;
    btn.addEventListener("click", function(){
      var open = body.style.maxHeight && body.style.maxHeight !== "0px";
      if(open){
        body.style.maxHeight = "0px"; body.style.opacity = "0";
        if(ico){ ico.style.transform = "rotate(0deg)"; ico.textContent = "+"; }
      } else {
        body.style.maxHeight = body.scrollHeight + "px"; body.style.opacity = "1";
        if(ico){ ico.style.transform = "rotate(45deg)"; }
      }
    });
  });

  // ---- form submit (contact page only) ----
  var form = document.getElementById("mz-form");
  var thanks = document.getElementById("mz-thanks");
  if(form && thanks){
    form.addEventListener("submit", function(e){
      e.preventDefault();
      form.style.display = "none";
      thanks.style.display = "block";
    });
  }
})();
