/* veronicanacci.com ✦ molecule, windows, taskbar */
(function () {
	"use strict";

	var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	var paused = reduced;

	/* ---------- meso-lactide, ball and stick, rotating ---------- */

	function buildLactide() {
		// Ring: O1 C2(=O) C3(H)(CH3) O4 C5(=O) C6(H)(CH3); meso = methyls on opposite faces.
		var atoms = [], bonds = [];
		var ring = ["O", "C", "C", "O", "C", "C"];
		var R = 1.45;
		for (var i = 0; i < 6; i++) {
			var a = Math.PI / 3 * i + Math.PI / 6;
			atoms.push({ e: ring[i], x: R * Math.cos(a), y: R * Math.sin(a), z: (i % 2 ? 0.22 : -0.22) });
		}
		for (i = 0; i < 6; i++) bonds.push([i, (i + 1) % 6, 1]);

		function add(e, from, out, up, dbl) {
			var p = atoms[from];
			var len = Math.hypot(p.x, p.y);
			var ux = p.x / len, uy = p.y / len;
			atoms.push({ e: e, x: p.x + ux * out, y: p.y + uy * out, z: p.z + up });
			bonds.push([from, atoms.length - 1, dbl ? 2 : 1]);
			return atoms.length - 1;
		}
		function methylH(c, sign) {
			var p = atoms[c];
			var len = Math.hypot(p.x, p.y), ux = p.x / len, uy = p.y / len;
			for (var k = 0; k < 3; k++) {
				var t = Math.PI * 2 / 3 * k;
				// spread around the C-methyl axis
				var px = -uy, py = ux;
				atoms.push({
					e: "H",
					x: p.x + ux * 0.35 + px * Math.cos(t) * 0.85,
					y: p.y + uy * 0.35 + py * Math.cos(t) * 0.85,
					z: p.z + sign * 0.45 + Math.sin(t) * 0.85
				});
				bonds.push([c, atoms.length - 1, 1]);
			}
		}

		add("O", 1, 1.2, 0, true);           // carbonyl on C2
		add("O", 4, 1.2, 0, true);           // carbonyl on C5
		var m1 = add("C", 2, 1.05, 1.0);     // methyl up on C3
		add("H", 2, 0.65, -0.85);            // H down on C3
		var m2 = add("C", 5, 1.05, -1.0);    // methyl down on C6
		add("H", 5, 0.65, 0.85);             // H up on C6
		methylH(m1, 1);
		methylH(m2, -1);
		// centre on the centroid and record the radius, so it always fits the canvas
		var cx = 0, cy = 0, cz = 0;
		atoms.forEach(function (a) { cx += a.x; cy += a.y; cz += a.z; });
		cx /= atoms.length; cy /= atoms.length; cz /= atoms.length;
		var rad = 0;
		atoms.forEach(function (a) {
			a.x -= cx; a.y -= cy; a.z -= cz;
			rad = Math.max(rad, Math.hypot(a.x, a.y, a.z));
		});
		return { atoms: atoms, bonds: bonds, radius: rad };
	}

	var STYLE = {
		C: { r: 0.34, core: "#e9fdff", rim: "#01cdfe", glow: "rgba(1,205,254,0.9)" },
		O: { r: 0.36, core: "#fff0fa", rim: "#ff2a9d", glow: "rgba(255,42,157,0.9)" },
		H: { r: 0.19, core: "#ffffff", rim: "#b967ff", glow: "rgba(185,103,255,0.8)" }
	};

	function initMolecule() {
		var canvas = document.getElementById("molecule");
		if (!canvas || !canvas.getContext) return;
		var ctx = canvas.getContext("2d");
		var mol = buildLactide();
		var dpr = Math.min(window.devicePixelRatio || 1, 2);
		var CAM = 11;
		var W, H, S;
		var rx = 0.5, ry = 0, tiltX = 0, tiltY = 0, dragging = false, lastX = 0, lastY = 0, spin = 0.0045;

		function resize() {
			var rect = canvas.getBoundingClientRect();
			W = Math.max(200, rect.width); H = W;
			canvas.width = W * dpr; canvas.height = H * dpr;
			S = W / (2 * (mol.radius + 0.4)) / (CAM / (CAM - mol.radius)) * 1.12;
		}

		function rotate(p) {
			var cy = Math.cos(ry + tiltY), sy = Math.sin(ry + tiltY);
			var cx = Math.cos(rx + tiltX), sx = Math.sin(rx + tiltX);
			var x = p.x * cy + p.z * sy;
			var z = -p.x * sy + p.z * cy;
			var y = p.y * cx - z * sx;
			z = p.y * sx + z * cx;
			var f = CAM / (CAM + z);
			return { x: W / 2 + x * S * f, y: H / 2 + y * S * f, z: z, f: f };
		}

		function draw() {
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, W, H);
			var P = mol.atoms.map(rotate);

			// bonds, back to front
			var order = mol.bonds.slice().sort(function (a, b) {
				return (P[b[0]].z + P[b[1]].z) - (P[a[0]].z + P[a[1]].z);
			});
			ctx.lineCap = "round";
			order.forEach(function (b) {
				var p = P[b[0]], q = P[b[1]];
				var depth = Math.max(0.35, Math.min(1, 0.75 - (p.z + q.z) / 8));
				var g = ctx.createLinearGradient(p.x, p.y, q.x, q.y);
				g.addColorStop(0, STYLE[mol.atoms[b[0]].e].rim);
				g.addColorStop(1, STYLE[mol.atoms[b[1]].e].rim);
				ctx.strokeStyle = g;
				ctx.globalAlpha = depth;
				ctx.shadowColor = "rgba(255,113,206,0.8)";
				ctx.shadowBlur = 10;
				var w = S * 0.09 * (p.f + q.f) / 2;
				if (b[2] === 2) {
					var dx = q.y - p.y, dy = p.x - q.x, l = Math.hypot(dx, dy) || 1;
					var o = w * 1.1;
					dx = dx / l * o; dy = dy / l * o;
					ctx.lineWidth = w * 0.75;
					ctx.beginPath(); ctx.moveTo(p.x + dx, p.y + dy); ctx.lineTo(q.x + dx, q.y + dy); ctx.stroke();
					ctx.beginPath(); ctx.moveTo(p.x - dx, p.y - dy); ctx.lineTo(q.x - dx, q.y - dy); ctx.stroke();
				} else {
					ctx.lineWidth = w;
					ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
				}
			});

			// atoms, back to front
			var idx = P.map(function (_, i) { return i; }).sort(function (a, b) { return P[b].z - P[a].z; });
			idx.forEach(function (i) {
				var p = P[i], st = STYLE[mol.atoms[i].e];
				var r = st.r * S * p.f;
				var depth = Math.max(0.45, Math.min(1, 0.8 - p.z / 6));
				ctx.globalAlpha = depth;
				ctx.shadowColor = st.glow;
				ctx.shadowBlur = 18;
				var g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
				g.addColorStop(0, st.core);
				g.addColorStop(0.55, st.rim);
				g.addColorStop(1, "#2d0b4e");
				ctx.fillStyle = g;
				ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
			});
			ctx.globalAlpha = 1;
			ctx.shadowBlur = 0;
		}

		function frame() {
			if (!paused && !dragging) { ry += spin; rx += spin * 0.35; }
			draw();
			requestAnimationFrame(frame);
		}

		// gentle parallax tilt from the pointer; drag to spin it yourself
		window.addEventListener("pointermove", function (e) {
			if (dragging) {
				ry += (e.clientX - lastX) * 0.01;
				rx += (e.clientY - lastY) * 0.01;
				lastX = e.clientX; lastY = e.clientY;
				return;
			}
			if (paused) return;
			tiltY = (e.clientX / window.innerWidth - 0.5) * 0.5;
			tiltX = (e.clientY / window.innerHeight - 0.5) * 0.3;
		});
		canvas.addEventListener("pointerdown", function (e) {
			dragging = true; lastX = e.clientX; lastY = e.clientY;
			canvas.style.cursor = "grabbing";
		});
		window.addEventListener("pointerup", function () { dragging = false; canvas.style.cursor = ""; });

		window.addEventListener("resize", resize);
		resize();
		requestAnimationFrame(frame);
	}

	/* ---------- windows + taskbar ---------- */

	function initWindows() {
		var tasks = document.getElementById("tasks");
		var wins = Array.prototype.slice.call(document.querySelectorAll(".win"));

		function focusWin(w) {
			w.classList.remove("closed", "minimised");
			w.scrollIntoView({ behavior: paused ? "auto" : "smooth", block: "start" });
			w.classList.add("flash");
			setTimeout(function () { w.classList.remove("flash"); }, 900);
		}

		wins.forEach(function (w) {
			var btn = document.createElement("button");
			btn.className = "task";
			btn.type = "button";
			btn.textContent = w.querySelector(".ico").textContent + " " + w.dataset.title;
			btn.addEventListener("click", function () { focusWin(w); });
			tasks.appendChild(btn);
			w._task = btn;

			w.querySelector(".min").addEventListener("click", function () {
				w.classList.toggle("minimised");
			});
			w.querySelector(".close").addEventListener("click", function () {
				w.classList.add("closed");
			});
			w.querySelector(".titlebar").addEventListener("dblclick", function () {
				w.classList.toggle("minimised");
			});
		});

		// light the taskbar button of the window in view
		if ("IntersectionObserver" in window) {
			var io = new IntersectionObserver(function (entries) {
				entries.forEach(function (en) { en.target._task.classList.toggle("on", en.isIntersecting); });
			}, { rootMargin: "-40% 0px -40% 0px" });
			wins.forEach(function (w) { io.observe(w); });
		}

		// in-page links reopen a closed window
		document.querySelectorAll('a[href^="#"]').forEach(function (a) {
			a.addEventListener("click", function () {
				var t = document.querySelector(a.getAttribute("href"));
				if (t && t.classList.contains("win")) t.classList.remove("closed", "minimised");
			});
		});
	}

	function initStart() {
		var start = document.getElementById("start");
		var menu = document.getElementById("startmenu");
		var motion = document.getElementById("motion");

		function setMenu(open) {
			menu.hidden = !open;
			start.setAttribute("aria-expanded", String(open));
		}
		start.addEventListener("click", function (e) {
			e.stopPropagation();
			setMenu(menu.hidden);
		});
		menu.addEventListener("click", function (e) {
			if (e.target.closest("a")) setMenu(false);
		});
		document.addEventListener("click", function (e) {
			if (!menu.hidden && !menu.contains(e.target)) setMenu(false);
		});
		document.addEventListener("keydown", function (e) {
			if (e.key === "Escape" && !menu.hidden) { setMenu(false); start.focus(); }
		});

		function setPaused(p) {
			paused = p;
			document.body.classList.toggle("still", p);
			motion.textContent = p ? "▶ Play visuals" : "⏸ Pause visuals";
		}
		motion.addEventListener("click", function () { setPaused(!paused); });
		setPaused(paused);
	}

	function initClock() {
		var el = document.getElementById("clock");
		function tick() {
			var d = new Date();
			el.textContent = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
			el.dateTime = d.toISOString();
		}
		tick();
		setInterval(tick, 15000);
		document.getElementById("year").textContent = new Date().getFullYear();
	}

	initMolecule();
	initWindows();
	initStart();
	initClock();
})();
