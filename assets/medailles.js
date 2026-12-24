// Quête de données — MÉDAILLES interactives (page Profil › Badges), choisies par Jean sur essais/medailles.html :
//  1. une médaille gagnée arrive TERNIE : on la frotte (souris, doigt) pour la nettoyer ; Entrée la nettoie d'un coup ;
//  2. une fois propre elle devient une médaille de métal brossé frappée, sur un fond qui scintille, et on peut la FAIRE TOURNER (glisser, flèches) : elle a de l'ÉPAISSEUR (des couches empilées),
//     elle ne devient donc jamais une ligne d'un pixel à 90° ; Entrée la retourne ;
//  3. « mouvement réduit » : pas d'inertie, pas de scintillement, rien ne bouge tout seul ; clavier et tactile partout ; le nom et l'état sont toujours écrits à côté (l'effet ne porte jamais l'information).
// La propreté est mémorisée dans « qdd:medailles » (décor seulement : ce n'est pas la progression, elle n'est ni exportée ni fusionnée).
(function () {
  'use strict';
  const CLE = 'qdd:medailles', DUREE = 10 * 60 * 1000, EP = 12, N = 9, calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lire = () => { try { return JSON.parse(localStorage.getItem(CLE) || '{}'); } catch { return {}; } }, ecrire = (o) => { try { localStorage.setItem(CLE, JSON.stringify(o)); } catch { /* navigation privée */ } };
  const lim = (x) => Math.max(0, Math.min(1, x)), pos = (el, ev) => { const r = el.getBoundingClientRect(); return [lim((ev.clientX - r.left) / r.width), lim((ev.clientY - r.top) / r.height)]; };
  function monter(m) {
    const icone = m.dataset.icone, propre0 = Date.now() - (Number(lire()[m.dataset.medaille]) || 0) < DUREE;   // RÈGLE : propre pendant 10 minutes après le nettoyage, même si la page est fermée ; ensuite la patine revient
    const tranches = Array.from({ length: N }, (_, k) => `<i class="tr" style="transform:translateZ(${(-EP / 2 + 1 + (k * (EP - 2)) / (N - 1)).toFixed(2)}px)"></i>`).join('');
    m.innerHTML = `<div class="scene"><div class="corps">${tranches}<div class="face avant" style="transform:translateZ(${EP / 2}px)"><svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${icone}"/></svg><span class="eclat"></span><canvas class="patine" aria-hidden="true"></canvas></div><div class="face arriere" aria-hidden="true" style="transform:rotateY(180deg) translateZ(${EP / 2}px)"><b>${m.dataset.nom || ''}</b><small>frappée le ${m.dataset.date || ''}</small></div></div></div><span class="scintille" aria-hidden="true">${Array.from({ length: 7 }, (_, k) => `<i style="left:${(k * 37 + 11) % 100}%;top:${(k * 53 + 7) % 100}%;animation-delay:${(k * 0.7).toFixed(1)}s"></i>`).join('')}</span>`;
    const corps = m.querySelector('.corps'), cv = m.querySelector('canvas'), g = cv.getContext('2d'), T = 120; cv.width = T; cv.height = T;
    let minuteur = 0, propre = propre0, gomme = 0, a = 0, vit = 0, bas = false, frottant = false, x0 = 0, raf = 0;   // frottant = geste de nettoyage en cours ; bas = geste de rotation en cours (deux gestes distincts)
    const patiner = () => { g.globalCompositeOperation = 'source-over'; const d = g.createRadialGradient(T / 2, T / 2, 6, T / 2, T / 2, T * 0.7); d.addColorStop(0, '#8d8574e6'); d.addColorStop(1, '#5d5648f2'); g.fillStyle = d; g.fillRect(0, 0, T, T); g.strokeStyle = '#ffffff1f'; for (let i = 0; i < 30; i++) { g.beginPath(); const p = (i * 37) % T, q = (i * 53) % T; g.moveTo(p, q); g.lineTo(p + 12, q + 4); g.stroke(); } gomme = 0; };
    const poser = () => { corps.style.setProperty('--a', a + 'deg'); };
    const fin = () => { propre = true; frottant = false; bas = false; g.clearRect(0, 0, T, T); m.classList.add('propre', 'brille'); setTimeout(() => m.classList.remove('brille'), 1800); const o = lire(); o[m.dataset.medaille] = Date.now(); ecrire(o); clearTimeout(minuteur); minuteur = setTimeout(() => m.remettreLaPatine(), DUREE); m.setAttribute('aria-label', m.dataset.etiquette + ' La médaille est propre : glisse pour la faire tourner.'); };
    // part de patine retirée dans le disque de la médaille (un pixel sur quatre) : la médaille est propre quand 60 % du disque est dégagé (avant : après 40 mouvements, même au même endroit)
    const degage = () => { const d = g.getImageData(0, 0, T, T).data; let c = 0, n = 0; for (let y = 0; y < T; y += 2) for (let x = 0; x < T; x += 2) { if ((x - T / 2) ** 2 + (y - T / 2) ** 2 > (T / 2) ** 2) continue; n++; if (d[(y * T + x) * 4 + 3] < 40) c++; } return n ? c / n : 0; };
    const frotter = (x, y) => { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x * T, y * T, 14, 0, 7); g.fill(); if (++gomme % 4 === 0 && !propre && degage() > 0.6) fin(); };
    const capturer = (el, id) => { try { el.setPointerCapture(id); } catch { /* pointeur simulé ou déjà relâché : sans importance */ } };
    const boucle = () => { a += vit; vit *= 0.95; poser(); raf = Math.abs(vit) > 0.05 ? requestAnimationFrame(boucle) : 0; };
    const lancer = (v) => { if (calme()) { a += v > 0 ? 180 : -180; poser(); return; } vit = v; if (!raf) raf = requestAnimationFrame(boucle); };
    if (propre0) { m.classList.add('propre'); g.clearRect(0, 0, T, T); } else patiner();
    cv.addEventListener('pointerdown', (ev) => { if (propre) return; frottant = true; capturer(cv, ev.pointerId); frotter(...pos(cv, ev)); });
    cv.addEventListener('pointermove', (ev) => { if (frottant && !propre) { if (ev.pointerType === 'mouse' && ev.buttons === 0) { frottant = false; return; } frotter(...pos(cv, ev)); } });
    const finGesteFrotte = () => { frottant = false; };
    cv.addEventListener('pointerup', finGesteFrotte); cv.addEventListener('pointercancel', finGesteFrotte); cv.addEventListener('lostpointercapture', finGesteFrotte);
    m.addEventListener('pointerdown', (ev) => { if (!propre || frottant || ev.target === cv) return; bas = true; x0 = ev.clientX; vit = 0; capturer(m, ev.pointerId); });   // un geste commencé en FROTTANT ne fait jamais tourner la médaille (avant : elle s'emballait dès qu'elle devenait propre)
    m.addEventListener('pointermove', (ev) => { if (!propre || !bas || calme()) return; if (ev.pointerType === 'mouse' && ev.buttons === 0) { bas = false; return; } const dx = ev.clientX - x0; x0 = ev.clientX; a += dx * 0.8; vit = dx * 0.8; poser(); });
    m.addEventListener('pointerup', () => { if (!propre || !bas) return; bas = false; if (!calme() && Math.abs(vit) > 0.3) lancer(vit); });
    const finGesteTourne = () => { bas = false; };
    m.addEventListener('pointercancel', finGesteTourne); m.addEventListener('lostpointercapture', finGesteTourne);   // un geste interrompu ne laisse plus la médaille « collée » au pointeur
    m.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (!propre) { if (calme()) fin(); else { let t = 0; const id = setInterval(() => { frotter(0.12 + t * 0.035, 0.18 + t * 0.03); t++; if (t > 30) { clearInterval(id); if (!propre) fin(); } }, 30); } } else { a = Math.round(a / 180) * 180 + 180; poser(); } }
      else if (propre && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { ev.preventDefault(); lancer(ev.key === 'ArrowLeft' ? -22 : 22); }
    });
    m.remettreLaPatine = () => { propre = false; gomme = 0; m.classList.remove('propre'); patiner(); a = 0; poser(); m.setAttribute('aria-label', m.dataset.etiquette); };
    m.nettoyer = () => { if (!propre) fin(); };   // bouton « tout nettoyer d'un coup »
    if (propre0) minuteur = setTimeout(() => m.remettreLaPatine(), Math.max(1000, DUREE - (Date.now() - Number(lire()[m.dataset.medaille]))));
  }
  function monterTout() { document.querySelectorAll('.med[data-medaille]').forEach((m) => { if (!m.dataset.monte) { m.dataset.monte = '1'; monter(m); } }); }
  document.addEventListener('click', (ev) => { if (ev.target.closest && ev.target.closest('[data-act="nettoyer-tout"]')) document.querySelectorAll('.med[data-medaille]').forEach((m) => m.nettoyer && m.nettoyer()); });
  window.QDDMedailles = { monterTout, CLE, DUREE };
  new MutationObserver(() => monterTout()).observe(document.body, { childList: true, subtree: true });   // la page Profil se redessine : on remonte les médailles neuves
  document.addEventListener('DOMContentLoaded', monterTout);
})();
