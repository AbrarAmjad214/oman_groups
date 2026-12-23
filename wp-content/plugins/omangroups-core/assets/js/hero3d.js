/* Oman Routes — 3D hero scene (Three.js). A stylised sports SUV built from code, or a .glb model. */
import * as THREE from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

function radialTexture(inner, outer) {
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d');
	const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
	gr.addColorStop(0, inner);
	gr.addColorStop(0.45, outer);
	gr.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = gr;
	g.fillRect(0, 0, 256, 256);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

/* ---------- the car ---------- */
function buildWheel(mats) {
	const wheel = new THREE.Group();
	const spin = new THREE.Group();
	wheel.add(spin);

	const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 48, 1).rotateX(Math.PI / 2), mats.tire);
	tire.castShadow = true;
	spin.add(tire);
	const wall = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 14, 48), mats.tire);
	wall.position.z = 0.13;
	spin.add(wall);

	const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.28, 40).rotateX(Math.PI / 2), mats.rimDark);
	spin.add(rim);
	const lip = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.018, 10, 48), mats.chrome);
	lip.position.z = 0.15;
	spin.add(lip);
	for (let i = 0; i < 5; i++) {
		const sp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.27, 0.04), mats.chrome);
		const a = (i / 5) * Math.PI * 2;
		sp.position.set(Math.sin(a) * 0.14, Math.cos(a) * 0.14, 0.155);
		sp.rotation.z = -a;
		spin.add(sp);
	}
	const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20).rotateX(Math.PI / 2), mats.accent);
	cap.position.z = 0.17;
	spin.add(cap);

	const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.08), mats.accent);
	caliper.position.set(0.17, 0.12, 0.1);
	caliper.rotation.z = 0.6;
	wheel.add(caliper);
	return { wheel, spin };
}

function buildCar(color, glow) {
	const car = new THREE.Group();
	const mats = {
		paint: new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.05 }),
		trim: new THREE.MeshStandardMaterial({ color: 0x0b0c0f, metalness: 0.4, roughness: 0.45 }),
		glass: new THREE.MeshPhysicalMaterial({ color: 0x080b10, metalness: 0.2, roughness: 0.03, clearcoat: 1, envMapIntensity: 1.6 }),
		chrome: new THREE.MeshStandardMaterial({ color: 0xe6e6e6, metalness: 1, roughness: 0.14 }),
		rimDark: new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.9, roughness: 0.3 }),
		tire: new THREE.MeshStandardMaterial({ color: 0x111214, metalness: 0, roughness: 0.88 }),
		accent: new THREE.MeshStandardMaterial({ color: glow, metalness: 0.5, roughness: 0.3, emissive: glow, emissiveIntensity: 0.25 }),
		head: new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false }),
		tail: new THREE.MeshBasicMaterial({ color: 0xff2533, toneMapped: false }),
		inner: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1 }),
	};

	// Body side profile (x = length, front is +x), extruded across the width.
	const s = new THREE.Shape();
	s.moveTo(2.24, 0.34);
	s.lineTo(1.9, 0.34);
	s.absarc(1.42, 0.4, 0.48, 0, Math.PI, false);
	s.lineTo(-0.94, 0.34);
	s.absarc(-1.42, 0.4, 0.48, 0, Math.PI, false);
	s.lineTo(-2.16, 0.34);
	s.lineTo(-2.27, 0.6);
	s.quadraticCurveTo(-2.32, 0.93, -2.02, 1.0);
	s.lineTo(-1.5, 1.03);
	s.lineTo(0.95, 1.0);
	s.quadraticCurveTo(1.85, 0.95, 2.2, 0.78);
	s.quadraticCurveTo(2.38, 0.62, 2.24, 0.34);
	const bodyGeo = new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.1, bevelSegments: 6, curveSegments: 28 });
	bodyGeo.translate(0, 0, -0.85);
	const body = new THREE.Mesh(bodyGeo, mats.paint);
	body.castShadow = true;
	body.receiveShadow = true;
	car.add(body);

	// Greenhouse (glass cabin)
	const c = new THREE.Shape();
	c.moveTo(-1.72, 0.98);
	c.quadraticCurveTo(-1.45, 1.42, -0.95, 1.47);
	c.lineTo(0.2, 1.48);
	c.quadraticCurveTo(0.55, 1.47, 1.22, 0.98);
	c.lineTo(-1.72, 0.98);
	const cabGeo = new THREE.ExtrudeGeometry(c, { depth: 1.42, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.07, bevelSegments: 5, curveSegments: 24 });
	cabGeo.translate(0, 0, -0.71);
	const cabin = new THREE.Mesh(cabGeo, mats.glass);
	cabin.castShadow = true;
	car.add(cabin);

	// Roof rails + B-pillars in body colour
	[-0.62, 0.62].forEach((z) => {
		const rail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.04, 0.05), mats.trim);
		rail.position.set(-0.4, 1.6, z);
		car.add(rail);
	});
	[-0.83, 0.83].forEach((z) => {
		const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.03), mats.trim);
		pillar.position.set(-0.3, 1.24, z);
		car.add(pillar);
	});

	// Dark wheel wells seen through the arches
	const wells = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.55, 1.62), mats.inner);
	wells.position.y = 0.6;
	car.add(wells);

	// Side skirts and bumpers
	[-1, 1].forEach((side) => {
		const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.09, 0.06), mats.trim);
		skirt.position.set(0, 0.38, side * 0.97);
		car.add(skirt);
		const line = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.018, 0.012), mats.chrome);
		line.position.set(-0.15, 0.97, side * 0.985);
		car.add(line);
		const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.1, 0.16), mats.paint);
		mirror.position.set(0.95, 1.08, side * 1.02);
		car.add(mirror);
		const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.02), mats.chrome);
		handle.position.set(0.1, 0.88, side * 0.99);
		const handle2 = handle.clone();
		handle2.position.x = -1.0;
		car.add(handle, handle2);
	});
	const grille = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 1.1), mats.trim);
	grille.position.set(2.27, 0.5, 0);
	car.add(grille);
	const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 1.4), mats.trim);
	diffuser.position.set(-2.22, 0.42, 0);
	car.add(diffuser);

	// Lights
	const heads = [];
	[-1, 1].forEach((side) => {
		const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.46), mats.head);
		h.position.set(2.24, 0.73, side * 0.6);
		h.rotation.y = side * 0.25;
		car.add(h);
		heads.push(h);
	});
	const drl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 1.6), mats.head);
	drl.position.set(2.29, 0.64, 0);
	car.add(drl);
	heads.push(drl);
	const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 1.86), mats.tail);
	tail.position.set(-2.24, 0.86, 0);
	car.add(tail);

	// Wheels
	const spins = [];
	[[1.42, 1], [1.42, -1], [-1.42, 1], [-1.42, -1]].forEach(([x, side]) => {
		const { wheel, spin } = buildWheel(mats);
		wheel.position.set(x, 0.42, side * 0.86);
		if (side < 0) { wheel.rotation.y = Math.PI; }
		spin.userData.dir = side < 0 ? -1 : 1;
		car.add(wheel);
		spins.push(spin);
	});

	return { car, spins, heads, mats };
}

/* ---------- scene ---------- */
export function mount(container, conf, section, opts = {}) {
	if (container._ogScene) { container._ogScene.destroy(); }
	const glowColor = new THREE.Color(conf.glow || '#E9B44C');
	const isSmall = () => container.clientWidth < 700;

	const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2));
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	container.appendChild(renderer.domElement);

	const scene = new THREE.Scene();
	const pmrem = new THREE.PMREMGenerator(renderer);
	const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environment = envTex;

	const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
	const target = new THREE.Vector3(0, 0.7, 0);

	// lights
	scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x1a1208, 0.5));
	const key = new THREE.DirectionalLight(0xffffff, 2.2);
	key.position.set(4, 9, 5);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.camera.left = -5; key.shadow.camera.right = 5; key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
	key.shadow.radius = 6;
	key.shadow.bias = -0.0004;
	scene.add(key);
	const rim = new THREE.SpotLight(glowColor, 60, 20, 0.6, 0.6);
	rim.position.set(-6, 4, -5);
	scene.add(rim);
	const front = new THREE.SpotLight(0xffffff, 0, 14, 0.5, 0.7);
	front.position.set(2.4, 0.75, 0);

	// floor
	const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.5 }));
	floor.rotation.x = -Math.PI / 2;
	floor.receiveShadow = true;
	scene.add(floor);
	const ao = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 3.2), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(0,0,0,0.85)', 'rgba(0,0,0,0.45)'), transparent: true, depthWrite: false }));
	ao.rotation.x = -Math.PI / 2;
	ao.position.y = 0.004;
	scene.add(ao);
	const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64), new THREE.MeshBasicMaterial({ map: radialTexture('rgba(255,255,255,0.42)', 'rgba(255,255,255,0.08)'), color: glowColor, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
	glowDisc.rotation.x = -Math.PI / 2;
	glowDisc.position.y = 0.002;
	scene.add(glowDisc);
	const rings = new THREE.Group();
	[3.4, 3.9, 4.6].forEach((r, i) => {
		const m = new THREE.Mesh(new THREE.RingGeometry(r, r + (i === 0 ? 0.035 : 0.012), 160, 1, 0, i === 1 ? Math.PI * 1.4 : Math.PI * 2), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: i === 0 ? 0.8 : 0.35, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
		m.rotation.x = -Math.PI / 2;
		m.position.y = 0.006 + i * 0.001;
		m.userData.speed = (i % 2 ? -1 : 1) * (0.08 + i * 0.05);
		rings.add(m);
	});
	scene.add(rings);

	// floating particles
	const pCount = isSmall() ? 160 : 320;
	const pGeo = new THREE.BufferGeometry();
	const pos = new Float32Array(pCount * 3);
	for (let i = 0; i < pCount; i++) {
		pos[i * 3] = (Math.random() - 0.5) * 16;
		pos[i * 3 + 1] = Math.random() * 6;
		pos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 2;
	}
	pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: glowColor, size: 0.035, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
	scene.add(particles);

	// speed streaks behind the car
	const streaks = new THREE.Group();
	for (let i = 0; i < 36; i++) {
		const len = 0.8 + Math.random() * 2.4;
		const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.012), new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffffff : glowColor, transparent: true, opacity: 0.1 + Math.random() * 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
		m.position.set((Math.random() - 0.5) * 18, 0.15 + Math.random() * 2.6, -2.4 - Math.random() * 5);
		m.userData.v = 2 + Math.random() * 5;
		streaks.add(m);
	}
	scene.add(streaks);

	// the car
	const holder = new THREE.Group();
	scene.add(holder);
	let built = null;
	if (conf.model === 'glb' && conf.glb) {
		import('../vendor/three/GLTFLoader.js').then(({ GLTFLoader }) => {
			new GLTFLoader().load(conf.glb, (gltf) => {
				const m = gltf.scene;
				const box = new THREE.Box3().setFromObject(m);
				const size = box.getSize(new THREE.Vector3());
				const k = 4.7 / Math.max(size.x, size.z);
				m.scale.setScalar(k);
				const b2 = new THREE.Box3().setFromObject(m);
				const ctr = b2.getCenter(new THREE.Vector3());
				m.position.set(-ctr.x, -b2.min.y, -ctr.z);
				if (size.z > size.x) { m.rotation.y = Math.PI / 2; }
				m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
				holder.add(m);
			}, undefined, () => { built = buildCar(new THREE.Color(conf.color), glowColor); holder.add(built.car); });
		});
	} else {
		built = buildCar(new THREE.Color(conf.color || '#C7962F'), glowColor);
		holder.add(built.car);
		built.car.add(front);
		front.target.position.set(8, 0, 0);
		built.car.add(front.target);
	}

	// interaction
	const baseRot = -0.62;
	let rotY = baseRot, velY = 0, dragging = false, lastX = 0, hoverX = 0, hoverY = 0;
	const el = renderer.domElement;
	const onDown = (e) => { dragging = true; lastX = e.clientX; velY = 0; el.setPointerCapture && el.setPointerCapture(e.pointerId); };
	const onMove = (e) => {
		const r = el.getBoundingClientRect();
		hoverX = ((e.clientX - r.left) / r.width - 0.5);
		hoverY = ((e.clientY - r.top) / r.height - 0.5);
		if (!dragging) { return; }
		const dx = e.clientX - lastX;
		lastX = e.clientX;
		velY = dx * 0.006;
		rotY += velY;
	};
	const onUp = () => { dragging = false; };
	el.addEventListener('pointerdown', onDown);
	window.addEventListener('pointermove', onMove, { passive: true });
	window.addEventListener('pointerup', onUp);

	// size
	const resize = () => {
		const w = container.clientWidth || 1, h = container.clientHeight || 1;
		renderer.setSize(w, h, false);
		camera.aspect = w / h;
		camera.fov = w / h < 1.1 ? 40 : 30;
		// On wide screens the text sits on the left, so shift the car to the right.
		const shift = w > 1024 ? w * 0.2 : 0;
		if (shift) { camera.setViewOffset(w, h, -shift, 0, w, h); } else { camera.clearViewOffset(); }
		camera.updateProjectionMatrix();
	};
	const ro = new ResizeObserver(resize);
	ro.observe(container);
	resize();

	// visibility
	let visible = true;
	const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 });
	io.observe(container);

	// intro: the car drives in, lights come on
	const clock = new THREE.Clock();
	const still = !!opts.reduce;
	let introT = still ? 1 : 0;
	holder.position.x = still ? 0 : -11;
	const ease = (t) => 1 - Math.pow(1 - t, 4);
	const camBase = new THREE.Vector3(6.4, 2.2, 7.6);
	camera.position.copy(camBase).multiplyScalar(isSmall() ? 1.25 : 1);
	camera.lookAt(target);
	let raf = 0, destroyed = false;
	section.classList.add('is-3d');

	function frame() {
		raf = requestAnimationFrame(frame);
		if (destroyed) { return; }
		if (!container.isConnected) { destroy(); return; }
		if (!visible) { clock.getDelta(); return; }
		const dt = Math.min(clock.getDelta(), 0.05);
		const t = clock.elapsedTime;

		// intro
		let speed = 0.4;
		if (introT < 1) {
			introT = Math.min(1, introT + dt / 2.2);
			const prevX = holder.position.x;
			holder.position.x = -11 + 11 * ease(introT);
			speed = (holder.position.x - prevX) / Math.max(dt, 0.001);
		}
		if (built) {
			built.spins.forEach((sp) => { sp.rotation.z -= (introT < 1 ? speed * dt / 0.42 : 0) * sp.userData.dir; });
			const lightsOn = introT > 0.85 ? Math.min(1, (introT - 0.85) / 0.15) : 0;
			const flicker = lightsOn < 1 ? (Math.sin(t * 60) > 0 ? 1 : 0.3) * lightsOn : 1;
			built.heads.forEach((h) => { h.material.color.setScalar(0.25 + 0.75 * flicker); });
			front.intensity = 40 * flicker;
		}

		// rotation: drag inertia, slow turntable, gentle hover lean
		if (!dragging) {
			velY *= 0.94;
			rotY += velY;
			if (conf.rotate && introT >= 1 && Math.abs(velY) < 0.002) { rotY += dt * 0.12; }
		}
		holder.rotation.y += ((rotY + hoverX * 0.25) - holder.rotation.y) * 0.08;
		holder.position.y = Math.sin(t * 1.6) * 0.015;

		// scroll: camera dives closer as the hero leaves
		const rect = section.getBoundingClientRect();
		const p = Math.min(1, Math.max(0, -rect.top / (rect.height || 1)));
		const small = isSmall();
		const cam = camBase.clone().multiplyScalar(small ? 1.25 : 1);
		cam.x -= p * 2.2; cam.y += p * 1.4 - hoverY * 0.4; cam.z -= p * 2.4;
		camera.position.lerp(cam, 0.08);
		camera.lookAt(target);

		rings.children.forEach((r) => { r.rotation.z += r.userData.speed * dt; });
		particles.rotation.y += dt * 0.02;
		const arr = particles.geometry.attributes.position.array;
		for (let i = 1; i < arr.length; i += 3) { arr[i] += dt * 0.12; if (arr[i] > 6) { arr[i] = 0; } }
		particles.geometry.attributes.position.needsUpdate = true;
		const sm = introT < 1 ? 6 : 1;
		streaks.children.forEach((m) => { m.position.x -= m.userData.v * dt * sm; if (m.position.x < -10) { m.position.x = 10; } });

		renderer.render(scene, camera);
	}
	frame();

	function destroy() {
		if (destroyed) { return; }
		destroyed = true;
		cancelAnimationFrame(raf);
		ro.disconnect(); io.disconnect();
		window.removeEventListener('pointermove', onMove);
		window.removeEventListener('pointerup', onUp);
		scene.traverse((o) => {
			if (o.geometry) { o.geometry.dispose(); }
			if (o.material) { [].concat(o.material).forEach((m) => { if (m.map) { m.map.dispose(); } m.dispose(); }); }
		});
		envTex.dispose(); pmrem.dispose(); renderer.dispose();
		if (el.parentNode) { el.parentNode.removeChild(el); }
		container._ogScene = null;
	}
	container._ogScene = { destroy };
	return container._ogScene;
}
