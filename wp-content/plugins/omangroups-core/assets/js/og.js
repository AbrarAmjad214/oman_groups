/* Oman Routes — front-end behaviour for the OG Elementor widgets. */
(function ($) {
	'use strict';

	var W = window, D = document, H = D.documentElement;
	var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var fine = W.matchMedia && W.matchMedia('(hover: hover) and (pointer: fine)').matches;
	var edit = false;
	var lenis = null;
	var cfg = W.OG || {};

	function gs() { return !!(W.gsap && W.ScrollTrigger); }
	function animOn(el) { return !edit && !reduce && gs() && !(el.closest && el.closest('.og-noanim')); }
	function $$(sel, root) { return Array.prototype.slice.call((root || D).querySelectorAll(sel)); }
	function desktop() { return W.innerWidth > 1024; }

	/* ---------- split headings into words ---------- */
	function splitWords(el) {
		if (el.getAttribute('data-og-done')) { return; }
		el.setAttribute('data-og-done', '1');
		(function walk(node) {
			Array.prototype.slice.call(node.childNodes).forEach(function (n) {
				if (n.nodeType === 3) {
					var parts = n.textContent.split(/(\s+)/);
					var frag = D.createDocumentFragment();
					parts.forEach(function (p) {
						if (!p) { return; }
						if (/^\s+$/.test(p)) { frag.appendChild(D.createTextNode(' ')); return; }
						var o = D.createElement('span'); o.className = 'og-w';
						var i = D.createElement('span'); i.className = 'og-wi'; i.textContent = p;
						o.appendChild(i); frag.appendChild(o);
					});
					n.parentNode.replaceChild(frag, n);
				} else if (n.nodeType === 1 && n.tagName !== 'BR') {
					walk(n);
				}
			});
		})(el);
	}

	/* ---------- scroll reveals ---------- */
	function reveal(root) {
		var on = animOn(root);
		$$('[data-og-split]', root).forEach(function (el) {
			if (!on) { el.style.opacity = 1; return; }
			splitWords(el);
			el.style.opacity = 1;
			gsap.from($$('.og-wi', el), {
				yPercent: 115, rotate: 4, duration: 1.1, ease: 'power4.out', stagger: 0.05,
				scrollTrigger: { trigger: el, start: 'top 90%', once: true }
			});
		});
		$$('[data-og-reveal]', root).forEach(function (el) {
			if (!on) { el.style.opacity = 1; return; }
			var type = el.getAttribute('data-og-reveal');
			var sibs = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
			var delay = Math.min(sibs, 6) * 0.08;
			var st = { trigger: el, start: 'top 90%', once: true };
			el.style.opacity = 1;
			if (type === 'mask') {
				var img = el.querySelector('img');
				gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out', delay: delay, scrollTrigger: st });
				if (img) { gsap.fromTo(img, { scale: 1.35 }, { scale: 1, duration: 1.8, ease: 'expo.out', delay: delay, scrollTrigger: st }); }
			} else if (type === 'scale') {
				gsap.from(el, { scale: 0.8, opacity: 0, duration: 1.2, ease: 'expo.out', delay: delay, scrollTrigger: st });
			} else if (type === 'left' || type === 'right') {
				gsap.from(el, { x: type === 'left' ? -80 : 80, opacity: 0, duration: 1.1, ease: 'expo.out', delay: delay, scrollTrigger: st });
			} else {
				gsap.from(el, { y: 60, opacity: 0, duration: 1.1, ease: 'expo.out', delay: delay, scrollTrigger: st });
			}
		});
		$$('[data-og-parallax]', root).forEach(function (el) {
			if (!on) { return; }
			var amt = parseFloat(el.getAttribute('data-og-parallax')) || 10;
			gsap.fromTo(el, { yPercent: -amt }, { yPercent: amt, ease: 'none', scrollTrigger: { trigger: el.closest('.og-sec') || el, start: 'top bottom', end: 'bottom top', scrub: true } });
		});
		if (fine && !reduce) { $$('[data-og-tilt]', root).forEach(tilt); }
	}

	/* ---------- 3D tilt on hover ---------- */
	function tilt(el) {
		if (el._ogTilt) { return; }
		el._ogTilt = 1;
		el.addEventListener('mousemove', function (e) {
			var r = el.getBoundingClientRect();
			var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
			el.style.transform = 'perspective(900px) rotateY(' + (x * 8) + 'deg) rotateX(' + (-y * 8) + 'deg) translateZ(0)';
		});
		el.addEventListener('mouseleave', function () { el.style.transform = ''; });
	}

	/* ---------- widget handlers ---------- */
	var handlers = {};

	handlers['og-hero'] = function (root) {
		var sec = root.querySelector('.og-hero');
		if (!sec) { return; }
		var conf = {};
		try { conf = JSON.parse(sec.getAttribute('data-og-hero') || '{}'); } catch (e) { conf = {}; }
		var box = sec.querySelector('.og-hero__bg');
		var webgl = (function () { try { var c = D.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
		if (box && webgl && !edit) {
			if (conf.effect === 'heat') {
				import(cfg.url + 'assets/js/heat.js?ver=' + cfg.ver).then(function (m) {
					if (box.isConnected) { m.mount(box, conf, sec, { reduce: reduce }); }
				}).catch(function (err) { if (W.console) { console.warn('OG hero:', err); } });
			} else if (conf.effect === 'glb' && conf.glb) {
				var stage = D.createElement('div');
				stage.className = 'og-hero__canvas';
				stage.style.cssText = 'position:absolute;inset:0';
				box.appendChild(stage);
				import(cfg.url + 'assets/js/hero3d.js?ver=' + cfg.ver).then(function (m) {
					if (stage.isConnected) { m.mount(stage, conf, sec, { reduce: reduce, edit: edit }); }
				}).catch(function (err) { if (W.console) { console.warn('OG 3D hero:', err); } });
			}
		}
		if (animOn(sec)) {
			var content = sec.querySelector('.og-hero__content');
			gsap.to(content, { y: -80, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom top', scrub: true } });
		}
	};

	/* split-flap route board */
	function board(sec) {
		var el = sec.querySelector('[data-og-board]');
		if (!el || el._og) { return; }
		el._og = 1;
		var routes = [];
		try { routes = JSON.parse(el.getAttribute('data-og-board') || '[]'); } catch (e) { routes = []; }
		if (routes.length < 2 || reduce || edit) { return; }
		var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
		var to = el.querySelector('.og-flap--to'), time = el.querySelector('.og-flap--time');
		var km = el.querySelector('[data-og-board-km]'), car = el.querySelector('[data-og-board-car]'), num = el.querySelector('[data-og-board-n]');
		var pad = function (n) { return (n < 10 ? '0' : '') + n; };
		var flip = function (wrap, text) {
			var cells = $$('span', wrap), want = String(text).toUpperCase().split('');
			cells.forEach(function (c, k) {
				var target = want[k] || ' ', steps = 3 + Math.floor(Math.random() * 6) + k, n = 0;
				var tick = function () {
					n++;
					var ch = n >= steps ? target : abc.charAt(Math.floor(Math.random() * abc.length));
					c.textContent = ch === ' ' ? '\u00a0' : ch;
					c.classList.remove('is-flip'); void c.offsetWidth; c.classList.add('is-flip');
					if (n < steps) { setTimeout(tick, 55); }
				};
				setTimeout(tick, k * 25);
			});
		};
		var i = 0;
		setInterval(function () {
			if (!el.isConnected || D.hidden) { return; }
			var r = el.getBoundingClientRect();
			if (r.bottom < 0 || r.top > W.innerHeight) { return; }
			i = (i + 1) % routes.length;
			var rt = routes[i];
			flip(to, rt.to); flip(time, rt.time);
			setTimeout(function () { km.textContent = rt.km; car.textContent = rt.car; num.textContent = pad(i + 1) + '/' + pad(routes.length); }, 300);
		}, 3800);
	}

	handlers['og-services'] = function (root) {
		var sec = root.querySelector('.og-services');
		if (!sec) { return; }
		if (sec.classList.contains('og-services--scroll') && animOn(sec) && desktop()) {
			var track = sec.querySelector('.og-services__track');
			var pin = sec;
			var dist = function () { return Math.max(0, track.scrollWidth - W.innerWidth + 120); };
			if (dist() > 0) {
				gsap.to(track, {
					x: function () { return -dist(); }, ease: 'none',
					scrollTrigger: { trigger: pin, start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 }
				});
			}
		}
		var float = sec.querySelector('.og-svlist__float');
		if (float && fine) {
			var img = float.querySelector('img');
			$$('.og-svlist a', sec).forEach(function (a) {
				a.addEventListener('mouseenter', function () { if (a.dataset.img) { img.src = a.dataset.img; float.classList.add('is-on'); } });
				a.addEventListener('mouseleave', function () { float.classList.remove('is-on'); });
			});
			sec.addEventListener('mousemove', function (e) {
				float.style.left = (e.clientX + 30) + 'px';
				float.style.top = (e.clientY - 110) + 'px';
			});
		}
	};

	handlers['og-fleet'] = function (root) {
		var sec = root.querySelector('.og-fleet');
		if (!sec) { return; }
		var cards = $$('.og-car', sec);
		$$('.og-tabs button', sec).forEach(function (b) {
			b.addEventListener('click', function () {
				$$('.og-tabs button', sec).forEach(function (x) { x.classList.remove('is-active'); });
				b.classList.add('is-active');
				var f = b.getAttribute('data-filter');
				cards.forEach(function (c) {
					var show = f === '*' || (' ' + c.getAttribute('data-cats') + ' ').indexOf(' ' + f + ' ') > -1;
					c.classList.toggle('is-hidden', !show);
				});
				var vis = cards.filter(function (c) { return !c.classList.contains('is-hidden'); });
				if (gs() && !reduce) { gsap.fromTo(vis, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'expo.out' }); }
				var vp = sec.querySelector('.og-fleet__viewport');
				if (vp) { vp.scrollLeft = 0; }
				if (gs()) { ScrollTrigger.refresh(); }
			});
		});
		var vp = sec.querySelector('.og-fleet--slider .og-fleet__viewport');
		if (!vp) { return; }
		var step = function () { var c = sec.querySelector('.og-car:not(.is-hidden)'); return c ? c.offsetWidth + 26 : 400; };
		var prev = sec.querySelector('[data-og-prev]'), next = sec.querySelector('[data-og-next]');
		if (prev) { prev.addEventListener('click', function () { vp.scrollBy({ left: -step(), behavior: 'smooth' }); }); }
		if (next) { next.addEventListener('click', function () { vp.scrollBy({ left: step(), behavior: 'smooth' }); }); }
		var bar = sec.querySelector('.og-fleet__progress span');
		var upd = function () {
			if (!bar) { return; }
			var max = vp.scrollWidth - vp.clientWidth;
			var p = max > 0 ? vp.scrollLeft / max : 1;
			bar.style.transform = 'scaleX(' + Math.max(0.12, p) + ')';
		};
		vp.addEventListener('scroll', upd, { passive: true }); upd();
		// drag to scroll with the mouse
		var down = false, sx = 0, sl = 0, moved = false;
		vp.addEventListener('mousedown', function (e) { down = true; moved = false; sx = e.pageX; sl = vp.scrollLeft; vp.classList.add('is-drag'); });
		W.addEventListener('mouseup', function () { down = false; vp.classList.remove('is-drag'); });
		vp.addEventListener('mousemove', function (e) { if (!down) { return; } var d = e.pageX - sx; if (Math.abs(d) > 5) { moved = true; } vp.scrollLeft = sl - d; });
		vp.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
		vp.addEventListener('dragstart', function (e) { e.preventDefault(); });
		// keep the wheel for page scrolling (Lenis)
		vp.setAttribute('data-lenis-prevent-touch', '');
	};

	handlers['og-steps'] = function (root) {
		var sec = root.querySelector('.og-steps');
		if (!sec) { return; }
		var car = sec.querySelector('.og-road__car'), fill = sec.querySelector('.og-road__fill');
		if (!car) { return; }
		var place = function (p) {
			car.style.left = (4 + p * 92) + '%';
			if (fill) { fill.style.transform = 'scaleX(' + (0.04 + p * 0.92) + ')'; }
		};
		if (!animOn(sec)) { place(0.5); return; }
		place(0);
		var o = { p: 0 };
		gsap.to(o, { p: 1, ease: 'none', onUpdate: function () { place(o.p); }, scrollTrigger: { trigger: sec, start: 'top 70%', end: 'bottom 60%', scrub: 0.8 } });
	};

	handlers['og-counters'] = function (root) {
		$$('[data-og-odo]', root).forEach(function (el) {
			if (el._og) { return; }
			el._og = 1;
			var val = String(el.getAttribute('data-og-odo') || '0').replace(/[^0-9]/g, '') || '0';
			var digits = val.split('');
			el.innerHTML = '';
			var reels = digits.map(function (d) {
				var cell = D.createElement('span'); cell.className = 'og-odo__d';
				var reel = D.createElement('span'); reel.className = 'og-odo__r';
				var html = '';
				for (var k = 0; k < 20; k++) { html += '<span>' + (k % 10) + '</span>'; }
				reel.innerHTML = html;
				cell.appendChild(reel); el.appendChild(cell);
				return { reel: reel, to: 10 + parseInt(d, 10) };
			});
			var spin = function (instant) {
				reels.forEach(function (r, k) {
					if (instant) { r.reel.style.transition = 'none'; }
					else { r.reel.style.transitionDelay = (k * 0.12) + 's'; }
					r.reel.style.transform = 'translateY(' + (-r.to * 1.35) + 'em)';
				});
			};
			if (!animOn(el)) { spin(true); return; }
			ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: function () { spin(false); } });
		});
	};

	handlers['og-testimonials'] = function (root) {
		var sec = root.querySelector('.og-testimonials--ring');
		if (!sec) { return; }
		var ring = sec.querySelector('.og-testi__ring');
		var cards = $$('.og-testi', sec);
		var n = cards.length;
		if (!ring || n < 2) { return; }
		var i = 0, timer = null;
		var layout = function () {
			if (!desktop()) { ring.style.transform = ''; cards.forEach(function (c) { c.style.opacity = ''; }); return; }
			var w = ring.offsetWidth;
			var r = Math.max(300, (w / 2) / Math.tan(Math.PI / n) + 60);
			if (n === 2) { r = 300; }
			ring.style.setProperty('--r', r + 'px');
			ring.style.transform = 'translateZ(' + (-r) + 'px) rotateY(' + (-i * 360 / n) + 'deg)';
			cards.forEach(function (c, k) {
				var d = Math.abs(((k - i) % n + n) % n);
				d = Math.min(d, n - d);
				c.style.opacity = d === 0 ? 1 : (d === 1 ? 0.35 : 0.08);
				c.style.pointerEvents = d === 0 ? 'auto' : 'none';
			});
			var tallest = 0; cards.forEach(function (c) { tallest = Math.max(tallest, c.offsetHeight); });
			sec.querySelector('.og-testi__stage').style.height = (tallest + 40) + 'px';
		};
		var go = function (d) { i = i + d; layout(); };
		var restart = function () { clearInterval(timer); if (!reduce && !edit) { timer = setInterval(function () { if (!ring.isConnected) { clearInterval(timer); return; } if (desktop()) { go(1); } }, 5000); } };
		var prev = sec.querySelector('[data-og-prev]'), next = sec.querySelector('[data-og-next]');
		if (prev) { prev.addEventListener('click', function () { go(-1); restart(); }); }
		if (next) { next.addEventListener('click', function () { go(1); restart(); }); }
		sec.addEventListener('mouseenter', function () { clearInterval(timer); });
		sec.addEventListener('mouseleave', restart);
		W.addEventListener('resize', layout);
		layout(); restart();
	};

	handlers['og-features'] = function (root) {
		var sec = root.querySelector('.og-story');
		if (!sec) { return; }
		var imgs = $$('.og-story__imgs img', sec), items = $$('.og-story__item', sec), count = sec.querySelector('.og-story__count');
		var bars = $$('.og-story__bars i', sec), capt = sec.querySelector('.og-story__capt');
		var set = function (k) {
			items.forEach(function (it, j) { it.classList.toggle('is-on', j === k); });
			imgs.forEach(function (im) { im.classList.toggle('is-on', im.getAttribute('data-k') === String(k)); });
			bars.forEach(function (b, j) { b.classList.toggle('is-on', j === k); b.classList.toggle('is-done', j < k); });
			if (count) { count.textContent = (k + 1 < 10 ? '0' : '') + (k + 1) + ' / ' + (items.length < 10 ? '0' : '') + items.length; }
			var h = items[k] && items[k].querySelector('h3');
			if (capt && h) { capt.textContent = h.textContent; }
		};
		set(0);
		items.forEach(function (it, k) {
			it.addEventListener('mouseenter', function () { if (W.matchMedia('(pointer:fine)').matches) { set(k); } });
			it.addEventListener('focus', function () { set(k); });
			it.addEventListener('click', function () { set(k); });
		});
		if (!gs() || edit) { return; }
		items.forEach(function (it, k) {
			ScrollTrigger.create({ trigger: it, start: 'top 62%', end: 'bottom 62%', onToggle: function (st) { if (st.isActive) { set(k); } } });
		});
	};

	handlers['og-video'] = function (root) {
		var sec = root.querySelector('.og-video');
		if (!sec) { return; }
		var bars = $$('.og-video__bar', sec), tc = sec.querySelector('[data-og-tc]'), subs = $$('.og-video__subs span', sec);
		if (subs.length > 1) {
			var si = 0;
			subs.forEach(function (s, k) { s.style.display = k ? 'none' : ''; });
			setInterval(function () { if (!sec.isConnected) { return; } subs[si].style.display = 'none'; si = (si + 1) % subs.length; subs[si].style.display = ''; }, 3200);
		}
		if (tc && !reduce) {
			var t0 = Date.now();
			setInterval(function () {
				var s = Math.floor((Date.now() - t0) / 1000), f = Math.floor(((Date.now() - t0) % 1000) / 41.6);
				var p = function (x) { return (x < 10 ? '0' : '') + x; };
				tc.textContent = '00:' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60) + ':' + p(f);
			}, 120);
		}
		if (animOn(sec) && bars.length) {
			gsap.fromTo(bars, { scaleY: 3.2 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 15%', scrub: true } });
		}
	};

	handlers['og-categories'] = function (root) {
		var box = root.querySelector('.og-doors');
		if (!box) { return; }
		var doors = $$('.og-door', box), cur = 0;
		var auto = box.getAttribute('data-og-auto') && !reduce && !edit;
		var open = function (k) {
			cur = (k + doors.length) % doors.length;
			doors.forEach(function (x, j) { x.classList.toggle('is-open', j === cur); });
		};
		doors.forEach(function (d, k) {
			d.addEventListener('mouseenter', function () { if (fine) { open(k); } });
			d.addEventListener('focus', function () { open(k); });
			// The bar on the open card is the timer: when it fills, the next card opens.
			var bar = d.querySelector('.og-door__bar i');
			if (bar) { bar.addEventListener('animationend', function () { if (d.classList.contains('is-open')) { open(k + 1); } }); }
		});
		var prev = root.querySelector('[data-og-prev]'), next = root.querySelector('[data-og-next]');
		if (prev) { prev.addEventListener('click', function () { open(cur - 1); }); }
		if (next) { next.addEventListener('click', function () { open(cur + 1); }); }
		if (!auto) { return; }
		box.classList.add('is-auto', 'is-paused');
		box.addEventListener('mouseenter', function () { box.classList.add('is-hover'); });
		box.addEventListener('mouseleave', function () { box.classList.remove('is-hover'); });
		if ('IntersectionObserver' in W) {
			new IntersectionObserver(function (en) { box.classList.toggle('is-paused', !en[0].isIntersecting); }, { threshold: 0.35 }).observe(box);
		} else { box.classList.remove('is-paused'); }
	};

	handlers['og-faq'] = function (root) {
		var items = $$('.og-acc__item', root);
		items.forEach(function (d) {
			var sum = d.querySelector('summary'), body = d.querySelector('.og-acc__a');
			sum.addEventListener('click', function (e) {
				if (!gs() || reduce) {
					if (!d.open) { items.forEach(function (o) { if (o !== d) { o.open = false; } }); }
					return;
				}
				e.preventDefault();
				if (d.open) {
					gsap.to(body, { height: 0, duration: 0.45, ease: 'power3.inOut', onComplete: function () { d.open = false; body.style.height = ''; } });
				} else {
					items.forEach(function (o) {
						if (o !== d && o.open) {
							var b = o.querySelector('.og-acc__a');
							gsap.to(b, { height: 0, duration: 0.45, ease: 'power3.inOut', onComplete: function () { o.open = false; b.style.height = ''; } });
						}
					});
					d.open = true;
					gsap.fromTo(body, { height: 0 }, { height: body.scrollHeight, duration: 0.55, ease: 'power3.out', onComplete: function () { body.style.height = ''; if (gs()) { ScrollTrigger.refresh(); } } });
				}
			});
		});
	};

	handlers['og-cta'] = function (root) {
		var car = root.querySelector('[data-og-drive]');
		if (car && animOn(car)) {
			gsap.fromTo(car, { xPercent: 70, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: car.closest('.og-sec'), start: 'top 85%', end: 'center 60%', scrub: 1 } });
		}
	};

	handlers['og-page-header'] = function (root) {
		var line = root.querySelector('.og-ph__line');
		if (line && animOn(line)) { gsap.from(line, { scaleX: 0, duration: 1.6, ease: 'expo.inOut', delay: 0.3 }); }
	};

	handlers['og-car-details'] = function (root) {
		var big = root.querySelector('.og-cd__big');
		$$('.og-cd__thumbs button', root).forEach(function (b) {
			b.addEventListener('click', function () {
				$$('.og-cd__thumbs button', root).forEach(function (x) { x.classList.remove('is-active'); });
				b.classList.add('is-active');
				if (!big) { return; }
				big.style.opacity = 0;
				setTimeout(function () { big.src = b.getAttribute('data-src'); big.onload = function () { big.style.opacity = 1; }; }, 200);
			});
		});
	};

	/* ---------- modal (video + lightbox) ---------- */
	function modal(html, cls) {
		var m = D.createElement('div');
		m.className = 'og-modal';
		m.innerHTML = '<button class="og-modal__close" type="button" aria-label="Close"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="og-modal__box ' + (cls || '') + '">' + html + '</div>';
		D.body.appendChild(m);
		if (lenis) { lenis.stop(); }
		requestAnimationFrame(function () { m.classList.add('is-open'); });
		var close = function () { m.classList.remove('is-open'); if (lenis) { lenis.start(); } setTimeout(function () { m.remove(); }, 400); D.removeEventListener('keydown', esc); };
		var esc = function (e) { if (e.key === 'Escape') { close(); } };
		m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.og-modal__close')) { close(); } });
		D.addEventListener('keydown', esc);
	}
	$(D).on('click', '[data-og-video]', function (e) {
		e.preventDefault();
		var src = this.getAttribute('data-og-video');
		modal('<iframe src="' + src.replace(/"/g, '') + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>');
	});
	$(D).on('click', '[data-og-lightbox]', function (e) {
		if (edit) { e.preventDefault(); return; }
		e.preventDefault();
		var img = D.createElement('img'); img.src = this.getAttribute('href'); img.alt = '';
		modal(img.outerHTML, 'is-img');
	});

	/* ---------- forms ---------- */
	$(D).on('submit', '[data-og-form]', function (e) {
		e.preventDefault();
		var form = this, msg = form.querySelector('.og-form__msg');
		var bad = $$('[required]', form).filter(function (f) { return !String(f.value || '').trim(); });
		msg.className = 'og-form__msg';
		if (bad.length) { msg.textContent = 'Please fill in the highlighted fields.'; msg.classList.add('is-err'); bad[0].focus(); bad.forEach(function (f) { f.style.borderColor = '#FF6B6B'; setTimeout(function () { f.style.borderColor = ''; }, 2500); }); return; }
		/* static (HTML) version: send the request on WhatsApp */
		var sd = new FormData(form), lines = [];
		var isBook = !!form.querySelector('[name=pickup_date],[name=car],[name=pickup_location]');
		sd.forEach(function (v, k) { v = String(v || '').trim(); if (v && k.charAt(0) !== '_' && k.indexOf('og_') !== 0 && k !== 'nonce' && k !== 'type' && k !== 'website') { lines.push(k.replace(/_/g, ' ').replace(/^./, function (c) { return c.toUpperCase(); }) + ': ' + v); } });
		var txt = (isBook ? 'Hello Oman Routes, I would like to book a car.' : 'Hello Oman Routes,') + '\n' + lines.join('\n');
		W.open('https://wa.me/' + (form.getAttribute('data-wa') || '96877858942') + '?text=' + encodeURIComponent(txt), '_blank', 'noopener');
		msg.textContent = 'Opening WhatsApp… send the message there and we will reply shortly.';
		msg.classList.add('is-ok');
		form.reset();
		return;
		var data = new FormData(form);
		data.append('action', 'og_form');
		data.append('nonce', cfg.nonce || '');
		form.classList.add('is-busy');
		msg.textContent = 'Sending…';
		fetch(cfg.ajax, { method: 'POST', body: data, credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (res) {
			form.classList.remove('is-busy');
			var ok = res && res.success;
			msg.textContent = (res && res.data && res.data.message) || (ok ? 'Thank you!' : 'Something went wrong. Please call us.');
			msg.classList.add(ok ? 'is-ok' : 'is-err');
			if (ok) {
				var wa = form.getAttribute('data-wa');
				if (wa) {
					var t = 'Hello Oman Routes, I would like to book a car.';
					['car', 'pickup_location', 'pickup_date', 'return_date', 'name', 'phone'].forEach(function (k) { var v = data.get(k); if (v) { t += '\n' + k.replace('_', ' ') + ': ' + v; } });
					W.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(t), '_blank', 'noopener');
				}
				form.reset();
			}
		}).catch(function () {
			form.classList.remove('is-busy');
			msg.textContent = 'Could not send. Please check your connection or call us.';
			msg.classList.add('is-err');
		});
	});

	/* ---------- site-wide ---------- */
	function header() {
		var hd = D.querySelector('[data-og-header]');
		if (!hd || hd._og) { return; }
		hd._og = 1;
		var last = 0;
		var onScroll = function () {
			var y = W.scrollY || W.pageYOffset;
			hd.classList.toggle('is-scrolled', y > 40);
			hd.classList.toggle('is-hidden', y > 400 && y > last + 4 && !H.classList.contains('og-menu-open'));
			if (y < last - 4) { hd.classList.remove('is-hidden'); }
			last = y;
		};
		W.addEventListener('scroll', onScroll, { passive: true }); onScroll();
		var burger = hd.querySelector('.og-burger');
		if (burger) {
			burger.addEventListener('click', function () {
				var open = !H.classList.contains('og-menu-open');
				H.classList.toggle('og-menu-open', open);
				hd.classList.toggle('og-menu-open', open);
				burger.setAttribute('aria-expanded', open ? 'true' : 'false');
				if (lenis) { open ? lenis.stop() : lenis.start(); }
			});
			$$('.og-drawer a', hd).forEach(function (a) { a.addEventListener('click', function () { H.classList.remove('og-menu-open'); hd.classList.remove('og-menu-open'); if (lenis) { lenis.start(); } }); });
		}
	}

	function magnetic() {
		if (!fine || reduce) { return; }
		$(D).on('mousemove', '[data-og-magnetic]', function (e) {
			var r = this.getBoundingClientRect();
			var x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
			this.style.transform = 'translate(' + (x * 0.18) + 'px,' + (y * 0.3) + 'px)';
		});
		$(D).on('mouseleave', '[data-og-magnetic]', function () { this.style.transform = ''; });
	}

	function smooth() {
		if (edit || reduce || !W.Lenis || !gs()) { return; }
		lenis = new W.Lenis({ lerp: 0.09, smoothWheel: true });
		W.ogLenis = lenis;
		lenis.on('scroll', ScrollTrigger.update);
		W.ogLenis = lenis;
		gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
		gsap.ticker.lagSmoothing(0);
		$(D).on('click', 'a[href^="#"]', function (e) {
			var id = this.getAttribute('href');
			if (id.length > 1 && D.querySelector(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -90 }); }
		});
	}

	var booted = false;
	function boot() {
		if (booted) { return; }
		booted = true;
		edit = !!(W.elementorFrontend && W.elementorFrontend.isEditMode && W.elementorFrontend.isEditMode());
		if (gs()) { gsap.registerPlugin(ScrollTrigger); }
		smooth(); header(); magnetic();
		setTimeout(function () { H.classList.add('og-ready'); }, 60);
		W.addEventListener('load', function () { if (gs()) { ScrollTrigger.refresh(); } });
	}

	function runWidget(el) {
		var root = el.jquery ? el[0] : el;
		if (!root) { return; }
		var type = (root.getAttribute('data-widget_type') || '').split('.')[0];
		boot();
		if (handlers[type]) { try { handlers[type](root); } catch (err) { if (W.console) { console.error(type, err); } } }
		if (type.indexOf('og-') === 0) { reveal(root); }
		if (type === 'og-header') { header(); }
	}

	$(W).on('elementor/frontend/init', function () {
		boot();
		elementorFrontend.hooks.addAction('frontend/element_ready/widget', function ($scope) { runWidget($scope); });
	});

	// Pages not rendered by Elementor's front end (fallback).
	$(function () {
		setTimeout(function () {
			if (W.elementorFrontend && W.elementorFrontend.hooks) { return; }
			boot();
			$$('.elementor-widget[data-widget_type^="og-"]').forEach(runWidget);
		}, 0);
	});
})(jQuery);

/* Back-to-top button: shows after scrolling down one screen. */
(function () {
	var b = document.querySelector('[data-og-totop]');
	if (!b) return;
	var t = function () { b.classList.toggle('is-on', window.scrollY > window.innerHeight * 0.6); };
	window.addEventListener('scroll', t, { passive: true });
	t();
	b.addEventListener('click', function () {
		if (window.ogLenis) { window.ogLenis.scrollTo(0); return; }
		window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
	});
})();
