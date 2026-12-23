/* Oman Routes — hero arch picture: desert heat haze, depth parallax and scroll zoom (plain WebGL). */
var VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';

var FRAG = [
	'precision mediump float;',
	'varying vec2 v;',
	'uniform sampler2D tex;',
	'uniform vec2 res, img, mouse;',
	'uniform float t, horizon, zoom, intro;',
	'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
	'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
	' return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
	'void main(){',
	' vec2 uv=vec2(v.x,1.-v.y);',
	// cover-fit the picture into the arch
	' float ra=res.x/res.y, ri=img.x/img.y;',
	' vec2 sc=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);',
	' uv=(uv-.5)*sc/zoom+.5;',
	// depth: lower in the frame is nearer, so it moves more with the mouse
	' float depth=smoothstep(horizon-.25,1.,uv.y);',
	' uv+=mouse*vec2(.018,.010)*(.25+depth*1.4);',
	// heat shimmer, strongest in a band just above and below the horizon
	' float band=exp(-pow((uv.y-horizon)*7.,2.));',
	' float ground=smoothstep(horizon,1.,uv.y)*.35;',
	' float w=n(vec2(uv.x*9.,uv.y*70.-t*2.2))-.5;',
	' float w2=n(vec2(uv.x*24.+t*.4,uv.y*140.-t*3.1))-.5;',
	' uv.x+=(w*.006+w2*.003)*(band+ground)*intro;',
	' uv.y+=(w2*.004)*band*intro;',
	' uv=clamp(uv,.001,.999);',
	' vec3 c=texture2D(tex,uv).rgb;',
	// mirage: a faint bright smear on the horizon
	' c+=vec3(.06,.045,.03)*band*(.6+.4*sin(t*1.3+uv.x*8.))*intro;',
	// warm grade, vignette, grain
	' c=mix(c,c*vec3(1.06,.98,.9),.5);',
	' vec2 q=v-.5; c*=1.-dot(q,q)*.7;',
	' c+=(h(v*res+fract(t))-.5)*.05;',
	' c*=intro*.15+.85;',
	' gl_FragColor=vec4(c,1.);',
	'}'
].join('\n');

function sh(gl, type, src) {
	var s = gl.createShader(type);
	gl.shaderSource(s, src);
	gl.compileShader(s);
	if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
	return s;
}

export function mount(box, conf, section, opts) {
	opts = opts || {};
	var img = box.querySelector('img');
	if (!img || !conf.img) { return null; }
	var canvas = document.createElement('canvas');
	var gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
	if (!gl) { return null; }

	var prog = gl.createProgram();
	gl.attachShader(prog, sh(gl, gl.VERTEX_SHADER, VERT));
	gl.attachShader(prog, sh(gl, gl.FRAGMENT_SHADER, FRAG));
	gl.linkProgram(prog);
	if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { return null; }
	gl.useProgram(prog);

	var buf = gl.createBuffer();
	gl.bindBuffer(gl.ARRAY_BUFFER, buf);
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
	var loc = gl.getAttribLocation(prog, 'p');
	gl.enableVertexAttribArray(loc);
	gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

	var u = {};
	['tex', 'res', 'img', 'mouse', 't', 'horizon', 'zoom', 'intro'].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });

	var tex = gl.createTexture();
	var ready = false, iw = 1, ih = 1;
	var pic = new Image();
	pic.crossOrigin = 'anonymous';
	pic.onload = function () {
		iw = pic.naturalWidth; ih = pic.naturalHeight;
		gl.bindTexture(gl.TEXTURE_2D, tex);
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		ready = true;
		box.appendChild(canvas);
		section.classList.add('is-gl');
	};
	pic.src = img.currentSrc || img.src || conf.img;

	var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
	function size() {
		var w = box.clientWidth, h = box.clientHeight;
		canvas.width = Math.max(2, Math.round(w * dpr));
		canvas.height = Math.max(2, Math.round(h * dpr));
		gl.viewport(0, 0, canvas.width, canvas.height);
	}
	size();
	var ro = window.ResizeObserver ? new ResizeObserver(size) : null;
	if (ro) { ro.observe(box); } else { window.addEventListener('resize', size); }

	var mx = 0, my = 0, tx = 0, ty = 0;
	function onMove(e) {
		var r = section.getBoundingClientRect();
		tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
		ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
	}
	if (!opts.reduce) { section.addEventListener('mousemove', onMove); }

	var visible = true;
	var io = window.IntersectionObserver ? new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }) : null;
	if (io) { io.observe(box); }

	var start = performance.now(), raf = 0, dead = false;
	function frame(now) {
		if (dead) { return; }
		raf = requestAnimationFrame(frame);
		if (!ready || !visible || !box.isConnected) { if (!box.isConnected) { destroy(); } return; }
		var t = (now - start) / 1000;
		mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
		var r = section.getBoundingClientRect();
		var sp = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)));
		var intro = opts.reduce ? 1 : Math.min(1, t / 1.6);
		gl.uniform1i(u.tex, 0);
		gl.uniform2f(u.res, canvas.width, canvas.height);
		gl.uniform2f(u.img, iw, ih);
		gl.uniform2f(u.mouse, mx, my);
		gl.uniform1f(u.t, opts.reduce ? 0 : t);
		gl.uniform1f(u.horizon, conf.horizon || 0.58);
		gl.uniform1f(u.zoom, 1.06 + sp * 0.22 + (1 - intro) * 0.08);
		gl.uniform1f(u.intro, opts.reduce ? 0.35 : intro);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
	}
	raf = requestAnimationFrame(frame);

	function destroy() {
		dead = true;
		cancelAnimationFrame(raf);
		if (ro) { ro.disconnect(); }
		if (io) { io.disconnect(); }
		section.removeEventListener('mousemove', onMove);
		var ext = gl.getExtension('WEBGL_lose_context');
		if (ext) { ext.loseContext(); }
	}
	return { destroy: destroy };
}
