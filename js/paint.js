/* Draws the movement plates on the canvas. Bones turn as solid pieces; muscles and skin are strips that bend along a line.
   Each part: { img, a (opacity), tint: [r, g, b, amount], tri: [x, y, u, v, ...] as a triangle strip }. */
const Paint = (() => {
  const cv = document.querySelector('#gl'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  const tex = {}; let prog, buf, U, last = null;
  function setup() {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
      in vec4 p; uniform vec4 v; out vec2 t; void main(){ t=p.zw; gl_Position=vec4((p.x-v.x)/v.z*2.-1.,1.-(p.y-v.y)/v.w*2.,0,1); }`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; in vec2 t; uniform sampler2D s; uniform float a; uniform vec4 c; out vec4 o; void main(){ vec4 q=texture(s,t); if(t.x<0.||t.x>1.||t.y<0.||t.y>1.) q=vec4(0); q.rgb=mix(q.rgb,c.rgb*q.a,c.a); o=q*a; }`));
    gl.linkProgram(prog); gl.useProgram(prog); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const l = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(['v', 'a', 'c'].map(k => [k, gl.getUniformLocation(prog, k)])); gl.enable(gl.BLEND);
    for (const k in tex) delete tex[k];
  }
  if (gl) { setup(); cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { setup(); if (last) draw(...last); }); }
  function load(name) {
    if (tex[name]) return tex[name];
    const T = tex[name] = { ready: false }, im = new Image();
    const put = (src, done) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !done); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      T.t = t; T.ready = true; if (last) draw(...last); };
    // some hosts treat the page's own images as foreign to the canvas; fetching the file avoids that
    im.onload = () => { try { put(im); } catch { fetch(im.src).then(r => r.blob()).then(b => createImageBitmap(b, { premultiplyAlpha: 'premultiply' })).then(b => put(b, true)); } };
    im.src = `img/${name}.webp`; return T;
  }
  // skins go down first at full strength, then the whole layer is faded, so overlaps don't show
  function draw(vb, skins, parts, fade) {
    last = [vb, skins, parts, fade]; if (!gl) return;
    const k = Math.min(3, devicePixelRatio || 1), W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(U.v, ...vb);
    const one = p => { const T = load(p.img); if (!T.ready) return; gl.bindTexture(gl.TEXTURE_2D, T.t); gl.uniform1f(U.a, p.a ?? 1); gl.uniform4f(U.c, ...(p.tint || [0, 0, 0, 0])); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p.tri), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLE_STRIP, 0, p.tri.length / 4); };
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); skins.forEach(one);
    if (load('m-trunk').ready) { gl.blendColor(0, 0, 0, fade); gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA); one({ img: 'm-trunk', tri: [vb[0], vb[1], .5, .5, vb[0] + vb[2], vb[1], .5, .5, vb[0], vb[1] + vb[3], .5, .5, vb[0] + vb[2], vb[1] + vb[3], .5, .5] }); }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); parts.forEach(one);
  }
  return { draw, ok: !!gl, clear: () => { last = null; if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } } };
})();
