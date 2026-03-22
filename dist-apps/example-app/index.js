(function(){"use strict";try{if(typeof document<"u"){var o=document.createElement("style");o.appendChild(document.createTextNode(".app{min-height:100vh;display:flex;flex-direction:column;background:var(--bg-color, #f5f5f5);color:var(--text-color, #333);font-family:system-ui,-apple-system,sans-serif}.app-header{padding:24px;text-align:center;background:var(--primary-color, #3498db);color:#fff}.app-header h1{margin:0 0 8px;font-size:24px}.app-description{margin:0;opacity:.9;font-size:14px}.app-main{flex:1;padding:24px;display:flex;flex-direction:column;align-items:center;gap:24px}.counter{text-align:center}.counter h2{margin:0 0 16px;color:var(--text-color, #333)}.counter-value{font-size:48px;font-weight:700;margin:16px 0}.counter-buttons{display:flex;gap:8px;justify-content:center}.counter-buttons button{width:48px;height:48px;font-size:24px;border:none;border-radius:8px;background:var(--primary-color, #3498db);color:#fff;cursor:pointer;transition:transform .1s,opacity .1s}.counter-buttons button:hover{opacity:.9}.counter-buttons button:active{transform:scale(.95)}.actions{display:flex;gap:12px;flex-wrap:wrap;justify-content:center}.actions button{padding:12px 24px;border:none;border-radius:8px;cursor:pointer;font-size:14px;transition:transform .1s,opacity .1s}.actions button:hover{opacity:.9}.actions button:active{transform:scale(.98)}.btn-secondary{background:#e0e0e0;color:#333}.btn-danger{background:#e74c3c;color:#fff}*{box-sizing:border-box}:root{--primary-color: #3498db;--text-color: #333;--bg-color: #f5f5f5}body{margin:0;padding:0}")),document.head.appendChild(o)}}catch(t){console.error("vite-plugin-css-injected-by-js",t)}})();
/**
* @vue/shared v3.5.30
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
// @__NO_SIDE_EFFECTS__
function Je(e) {
  const t = /* @__PURE__ */ Object.create(null);
  for (const n of e.split(",")) t[n] = 1;
  return (n) => n in t;
}
const B = process.env.NODE_ENV !== "production" ? Object.freeze({}) : {}, Et = process.env.NODE_ENV !== "production" ? Object.freeze([]) : [], Q = () => {
}, Ss = () => !1, qt = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // uppercase letter
(e.charCodeAt(2) > 122 || e.charCodeAt(2) < 97), gn = (e) => e.startsWith("onUpdate:"), Y = Object.assign, uo = (e, t) => {
  const n = e.indexOf(t);
  n > -1 && e.splice(n, 1);
}, Br = Object.prototype.hasOwnProperty, j = (e, t) => Br.call(e, t), T = Array.isArray, ct = (e) => Gt(e) === "[object Map]", Cs = (e) => Gt(e) === "[object Set]", Uo = (e) => Gt(e) === "[object Date]", $ = (e) => typeof e == "function", G = (e) => typeof e == "string", je = (e) => typeof e == "symbol", L = (e) => e !== null && typeof e == "object", ao = (e) => (L(e) || $(e)) && $(e.then) && $(e.catch), Ts = Object.prototype.toString, Gt = (e) => Ts.call(e), po = (e) => Gt(e).slice(8, -1), $s = (e) => Gt(e) === "[object Object]", ho = (e) => G(e) && e !== "NaN" && e[0] !== "-" && "" + parseInt(e, 10) === e, It = /* @__PURE__ */ Je(
  // the leading comma is intentional so empty string "" is also included
  ",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"
), kr = /* @__PURE__ */ Je(
  "bind,cloak,else-if,else,for,html,if,model,on,once,pre,show,slot,text,memo"
), Vn = (e) => {
  const t = /* @__PURE__ */ Object.create(null);
  return (n) => t[n] || (t[n] = e(n));
}, qr = /-\w/g, pe = Vn(
  (e) => e.replace(qr, (t) => t.slice(1).toUpperCase())
), Gr = /\B([A-Z])/g, tt = Vn(
  (e) => e.replace(Gr, "-$1").toLowerCase()
), Sn = Vn((e) => e.charAt(0).toUpperCase() + e.slice(1)), rt = Vn(
  (e) => e ? `on${Sn(e)}` : ""
), Ie = (e, t) => !Object.is(e, t), St = (e, ...t) => {
  for (let n = 0; n < e.length; n++)
    e[n](...t);
}, mn = (e, t, n, o = !1) => {
  Object.defineProperty(e, t, {
    configurable: !0,
    enumerable: !1,
    writable: o,
    value: n
  });
}, Jr = (e) => {
  const t = parseFloat(e);
  return isNaN(t) ? e : t;
};
let Ko;
const Jt = () => Ko || (Ko = typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : typeof window < "u" ? window : typeof global < "u" ? global : {});
function go(e) {
  if (T(e)) {
    const t = {};
    for (let n = 0; n < e.length; n++) {
      const o = e[n], s = G(o) ? Zr(o) : go(o);
      if (s)
        for (const r in s)
          t[r] = s[r];
    }
    return t;
  } else if (G(e) || L(e))
    return e;
}
const Yr = /;(?![^(]*\))/g, zr = /:([^]+)/, Xr = /\/\*[^]*?\*\//g;
function Zr(e) {
  const t = {};
  return e.replace(Xr, "").split(Yr).forEach((n) => {
    if (n) {
      const o = n.split(zr);
      o.length > 1 && (t[o[0].trim()] = o[1].trim());
    }
  }), t;
}
function mo(e) {
  let t = "";
  if (G(e))
    t = e;
  else if (T(e))
    for (let n = 0; n < e.length; n++) {
      const o = mo(e[n]);
      o && (t += o + " ");
    }
  else if (L(e))
    for (const n in e)
      e[n] && (t += n + " ");
  return t.trim();
}
const Qr = "html,body,base,head,link,meta,style,title,address,article,aside,footer,header,hgroup,h1,h2,h3,h4,h5,h6,nav,section,div,dd,dl,dt,figcaption,figure,picture,hr,img,li,main,ol,p,pre,ul,a,b,abbr,bdi,bdo,br,cite,code,data,dfn,em,i,kbd,mark,q,rp,rt,ruby,s,samp,small,span,strong,sub,sup,time,u,var,wbr,area,audio,map,track,video,embed,object,param,source,canvas,script,noscript,del,ins,caption,col,colgroup,table,thead,tbody,td,th,tr,button,datalist,fieldset,form,input,label,legend,meter,optgroup,option,output,progress,select,textarea,details,dialog,menu,summary,template,blockquote,iframe,tfoot", ei = "svg,animate,animateMotion,animateTransform,circle,clipPath,color-profile,defs,desc,discard,ellipse,feBlend,feColorMatrix,feComponentTransfer,feComposite,feConvolveMatrix,feDiffuseLighting,feDisplacementMap,feDistantLight,feDropShadow,feFlood,feFuncA,feFuncB,feFuncG,feFuncR,feGaussianBlur,feImage,feMerge,feMergeNode,feMorphology,feOffset,fePointLight,feSpecularLighting,feSpotLight,feTile,feTurbulence,filter,foreignObject,g,hatch,hatchpath,image,line,linearGradient,marker,mask,mesh,meshgradient,meshpatch,meshrow,metadata,mpath,path,pattern,polygon,polyline,radialGradient,rect,set,solidcolor,stop,switch,symbol,text,textPath,title,tspan,unknown,use,view", ti = "annotation,annotation-xml,maction,maligngroup,malignmark,math,menclose,merror,mfenced,mfrac,mfraction,mglyph,mi,mlabeledtr,mlongdiv,mmultiscripts,mn,mo,mover,mpadded,mphantom,mprescripts,mroot,mrow,ms,mscarries,mscarry,msgroup,msline,mspace,msqrt,msrow,mstack,mstyle,msub,msubsup,msup,mtable,mtd,mtext,mtr,munder,munderover,none,semantics", ni = /* @__PURE__ */ Je(Qr), oi = /* @__PURE__ */ Je(ei), si = /* @__PURE__ */ Je(ti), ri = "itemscope,allowfullscreen,formnovalidate,ismap,nomodule,novalidate,readonly", ii = /* @__PURE__ */ Je(ri);
function As(e) {
  return !!e || e === "";
}
function ci(e, t) {
  if (e.length !== t.length) return !1;
  let n = !0;
  for (let o = 0; n && o < e.length; o++)
    n = _o(e[o], t[o]);
  return n;
}
function _o(e, t) {
  if (e === t) return !0;
  let n = Uo(e), o = Uo(t);
  if (n || o)
    return n && o ? e.getTime() === t.getTime() : !1;
  if (n = je(e), o = je(t), n || o)
    return e === t;
  if (n = T(e), o = T(t), n || o)
    return n && o ? ci(e, t) : !1;
  if (n = L(e), o = L(t), n || o) {
    if (!n || !o)
      return !1;
    const s = Object.keys(e).length, r = Object.keys(t).length;
    if (s !== r)
      return !1;
    for (const i in e) {
      const c = e.hasOwnProperty(i), f = t.hasOwnProperty(i);
      if (c && !f || !c && f || !_o(e[i], t[i]))
        return !1;
    }
  }
  return String(e) === String(t);
}
const Ps = (e) => !!(e && e.__v_isRef === !0), Is = (e) => G(e) ? e : e == null ? "" : T(e) || L(e) && (e.toString === Ts || !$(e.toString)) ? Ps(e) ? Is(e.value) : JSON.stringify(e, Ms, 2) : String(e), Ms = (e, t) => Ps(t) ? Ms(e, t.value) : ct(t) ? {
  [`Map(${t.size})`]: [...t.entries()].reduce(
    (n, [o, s], r) => (n[jn(o, r) + " =>"] = s, n),
    {}
  )
} : Cs(t) ? {
  [`Set(${t.size})`]: [...t.values()].map((n) => jn(n))
} : je(t) ? jn(t) : L(t) && !T(t) && !$s(t) ? String(t) : t, jn = (e, t = "") => {
  var n;
  return (
    // Symbol.description in es2019+ so we need to cast here to pass
    // the lib: es2016 check
    je(e) ? `Symbol(${(n = e.description) != null ? n : t})` : e
  );
};
/**
* @vue/reactivity v3.5.30
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
function Oe(e, ...t) {
  console.warn(`[Vue warn] ${e}`, ...t);
}
let ae;
class li {
  // TODO isolatedDeclarations "__v_skip"
  constructor(t = !1) {
    this.detached = t, this._active = !0, this._on = 0, this.effects = [], this.cleanups = [], this._isPaused = !1, this.__v_skip = !0, this.parent = ae, !t && ae && (this.index = (ae.scopes || (ae.scopes = [])).push(
      this
    ) - 1);
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = !0;
      let t, n;
      if (this.scopes)
        for (t = 0, n = this.scopes.length; t < n; t++)
          this.scopes[t].pause();
      for (t = 0, n = this.effects.length; t < n; t++)
        this.effects[t].pause();
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active && this._isPaused) {
      this._isPaused = !1;
      let t, n;
      if (this.scopes)
        for (t = 0, n = this.scopes.length; t < n; t++)
          this.scopes[t].resume();
      for (t = 0, n = this.effects.length; t < n; t++)
        this.effects[t].resume();
    }
  }
  run(t) {
    if (this._active) {
      const n = ae;
      try {
        return ae = this, t();
      } finally {
        ae = n;
      }
    } else process.env.NODE_ENV !== "production" && Oe("cannot run an inactive effect scope.");
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    ++this._on === 1 && (this.prevScope = ae, ae = this);
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    this._on > 0 && --this._on === 0 && (ae = this.prevScope, this.prevScope = void 0);
  }
  stop(t) {
    if (this._active) {
      this._active = !1;
      let n, o;
      for (n = 0, o = this.effects.length; n < o; n++)
        this.effects[n].stop();
      for (this.effects.length = 0, n = 0, o = this.cleanups.length; n < o; n++)
        this.cleanups[n]();
      if (this.cleanups.length = 0, this.scopes) {
        for (n = 0, o = this.scopes.length; n < o; n++)
          this.scopes[n].stop(!0);
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !t) {
        const s = this.parent.scopes.pop();
        s && s !== this && (this.parent.scopes[this.index] = s, s.index = this.index);
      }
      this.parent = void 0;
    }
  }
}
function fi() {
  return ae;
}
let K;
const Hn = /* @__PURE__ */ new WeakSet();
class Rs {
  constructor(t) {
    this.fn = t, this.deps = void 0, this.depsTail = void 0, this.flags = 5, this.next = void 0, this.cleanup = void 0, this.scheduler = void 0, ae && ae.active && ae.effects.push(this);
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    this.flags & 64 && (this.flags &= -65, Hn.has(this) && (Hn.delete(this), this.trigger()));
  }
  /**
   * @internal
   */
  notify() {
    this.flags & 2 && !(this.flags & 32) || this.flags & 8 || js(this);
  }
  run() {
    if (!(this.flags & 1))
      return this.fn();
    this.flags |= 2, Wo(this), Hs(this);
    const t = K, n = be;
    K = this, be = !0;
    try {
      return this.fn();
    } finally {
      process.env.NODE_ENV !== "production" && K !== this && Oe(
        "Active effect was not restored correctly - this is likely a Vue internal bug."
      ), Ls(this), K = t, be = n, this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let t = this.deps; t; t = t.nextDep)
        No(t);
      this.deps = this.depsTail = void 0, Wo(this), this.onStop && this.onStop(), this.flags &= -2;
    }
  }
  trigger() {
    this.flags & 64 ? Hn.add(this) : this.scheduler ? this.scheduler() : this.runIfDirty();
  }
  /**
   * @internal
   */
  runIfDirty() {
    Yn(this) && this.run();
  }
  get dirty() {
    return Yn(this);
  }
}
let Fs = 0, Mt, Rt;
function js(e, t = !1) {
  if (e.flags |= 8, t) {
    e.next = Rt, Rt = e;
    return;
  }
  e.next = Mt, Mt = e;
}
function vo() {
  Fs++;
}
function Eo() {
  if (--Fs > 0)
    return;
  if (Rt) {
    let t = Rt;
    for (Rt = void 0; t; ) {
      const n = t.next;
      t.next = void 0, t.flags &= -9, t = n;
    }
  }
  let e;
  for (; Mt; ) {
    let t = Mt;
    for (Mt = void 0; t; ) {
      const n = t.next;
      if (t.next = void 0, t.flags &= -9, t.flags & 1)
        try {
          t.trigger();
        } catch (o) {
          e || (e = o);
        }
      t = n;
    }
  }
  if (e) throw e;
}
function Hs(e) {
  for (let t = e.deps; t; t = t.nextDep)
    t.version = -1, t.prevActiveLink = t.dep.activeLink, t.dep.activeLink = t;
}
function Ls(e) {
  let t, n = e.depsTail, o = n;
  for (; o; ) {
    const s = o.prevDep;
    o.version === -1 ? (o === n && (n = s), No(o), ui(o)) : t = o, o.dep.activeLink = o.prevActiveLink, o.prevActiveLink = void 0, o = s;
  }
  e.deps = t, e.depsTail = n;
}
function Yn(e) {
  for (let t = e.deps; t; t = t.nextDep)
    if (t.dep.version !== t.version || t.dep.computed && (Us(t.dep.computed) || t.dep.version !== t.version))
      return !0;
  return !!e._dirty;
}
function Us(e) {
  if (e.flags & 4 && !(e.flags & 16) || (e.flags &= -17, e.globalVersion === Lt) || (e.globalVersion = Lt, !e.isSSR && e.flags & 128 && (!e.deps && !e._dirty || !Yn(e))))
    return;
  e.flags |= 2;
  const t = e.dep, n = K, o = be;
  K = e, be = !0;
  try {
    Hs(e);
    const s = e.fn(e._value);
    (t.version === 0 || Ie(s, e._value)) && (e.flags |= 128, e._value = s, t.version++);
  } catch (s) {
    throw t.version++, s;
  } finally {
    K = n, be = o, Ls(e), e.flags &= -3;
  }
}
function No(e, t = !1) {
  const { dep: n, prevSub: o, nextSub: s } = e;
  if (o && (o.nextSub = s, e.prevSub = void 0), s && (s.prevSub = o, e.nextSub = void 0), process.env.NODE_ENV !== "production" && n.subsHead === e && (n.subsHead = s), n.subs === e && (n.subs = o, !o && n.computed)) {
    n.computed.flags &= -5;
    for (let r = n.computed.deps; r; r = r.nextDep)
      No(r, !0);
  }
  !t && !--n.sc && n.map && n.map.delete(n.key);
}
function ui(e) {
  const { prevDep: t, nextDep: n } = e;
  t && (t.nextDep = n, e.prevDep = void 0), n && (n.prevDep = t, e.nextDep = void 0);
}
let be = !0;
const Ks = [];
function De() {
  Ks.push(be), be = !1;
}
function we() {
  const e = Ks.pop();
  be = e === void 0 ? !0 : e;
}
function Wo(e) {
  const { cleanup: t } = e;
  if (e.cleanup = void 0, t) {
    const n = K;
    K = void 0;
    try {
      t();
    } finally {
      K = n;
    }
  }
}
let Lt = 0;
class ai {
  constructor(t, n) {
    this.sub = t, this.dep = n, this.version = n.version, this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class bo {
  // TODO isolatedDeclarations "__v_skip"
  constructor(t) {
    this.computed = t, this.version = 0, this.activeLink = void 0, this.subs = void 0, this.map = void 0, this.key = void 0, this.sc = 0, this.__v_skip = !0, process.env.NODE_ENV !== "production" && (this.subsHead = void 0);
  }
  track(t) {
    if (!K || !be || K === this.computed)
      return;
    let n = this.activeLink;
    if (n === void 0 || n.sub !== K)
      n = this.activeLink = new ai(K, this), K.deps ? (n.prevDep = K.depsTail, K.depsTail.nextDep = n, K.depsTail = n) : K.deps = K.depsTail = n, Ws(n);
    else if (n.version === -1 && (n.version = this.version, n.nextDep)) {
      const o = n.nextDep;
      o.prevDep = n.prevDep, n.prevDep && (n.prevDep.nextDep = o), n.prevDep = K.depsTail, n.nextDep = void 0, K.depsTail.nextDep = n, K.depsTail = n, K.deps === n && (K.deps = o);
    }
    return process.env.NODE_ENV !== "production" && K.onTrack && K.onTrack(
      Y(
        {
          effect: K
        },
        t
      )
    ), n;
  }
  trigger(t) {
    this.version++, Lt++, this.notify(t);
  }
  notify(t) {
    vo();
    try {
      if (process.env.NODE_ENV !== "production")
        for (let n = this.subsHead; n; n = n.nextSub)
          n.sub.onTrigger && !(n.sub.flags & 8) && n.sub.onTrigger(
            Y(
              {
                effect: n.sub
              },
              t
            )
          );
      for (let n = this.subs; n; n = n.prevSub)
        n.sub.notify() && n.sub.dep.notify();
    } finally {
      Eo();
    }
  }
}
function Ws(e) {
  if (e.dep.sc++, e.sub.flags & 4) {
    const t = e.dep.computed;
    if (t && !e.dep.subs) {
      t.flags |= 20;
      for (let o = t.deps; o; o = o.nextDep)
        Ws(o);
    }
    const n = e.dep.subs;
    n !== e && (e.prevSub = n, n && (n.nextSub = e)), process.env.NODE_ENV !== "production" && e.dep.subsHead === void 0 && (e.dep.subsHead = e), e.dep.subs = e;
  }
}
const zn = /* @__PURE__ */ new WeakMap(), lt = /* @__PURE__ */ Symbol(
  process.env.NODE_ENV !== "production" ? "Object iterate" : ""
), Xn = /* @__PURE__ */ Symbol(
  process.env.NODE_ENV !== "production" ? "Map keys iterate" : ""
), Ut = /* @__PURE__ */ Symbol(
  process.env.NODE_ENV !== "production" ? "Array iterate" : ""
);
function Z(e, t, n) {
  if (be && K) {
    let o = zn.get(e);
    o || zn.set(e, o = /* @__PURE__ */ new Map());
    let s = o.get(n);
    s || (o.set(n, s = new bo()), s.map = o, s.key = n), process.env.NODE_ENV !== "production" ? s.track({
      target: e,
      type: t,
      key: n
    }) : s.track();
  }
}
function Me(e, t, n, o, s, r) {
  const i = zn.get(e);
  if (!i) {
    Lt++;
    return;
  }
  const c = (f) => {
    f && (process.env.NODE_ENV !== "production" ? f.trigger({
      target: e,
      type: t,
      key: n,
      newValue: o,
      oldValue: s,
      oldTarget: r
    }) : f.trigger());
  };
  if (vo(), t === "clear")
    i.forEach(c);
  else {
    const f = T(e), d = f && ho(n);
    if (f && n === "length") {
      const p = Number(o);
      i.forEach((a, m) => {
        (m === "length" || m === Ut || !je(m) && m >= p) && c(a);
      });
    } else
      switch ((n !== void 0 || i.has(void 0)) && c(i.get(n)), d && c(i.get(Ut)), t) {
        case "add":
          f ? d && c(i.get("length")) : (c(i.get(lt)), ct(e) && c(i.get(Xn)));
          break;
        case "delete":
          f || (c(i.get(lt)), ct(e) && c(i.get(Xn)));
          break;
        case "set":
          ct(e) && c(i.get(lt));
          break;
      }
  }
  Eo();
}
function gt(e) {
  const t = /* @__PURE__ */ I(e);
  return t === e ? t : (Z(t, "iterate", Ut), /* @__PURE__ */ de(e) ? t : t.map(Ge));
}
function yo(e) {
  return Z(e = /* @__PURE__ */ I(e), "iterate", Ut), e;
}
function Ae(e, t) {
  return /* @__PURE__ */ He(e) ? Kt(/* @__PURE__ */ ft(e) ? Ge(t) : t) : Ge(t);
}
const pi = {
  __proto__: null,
  [Symbol.iterator]() {
    return Ln(this, Symbol.iterator, (e) => Ae(this, e));
  },
  concat(...e) {
    return gt(this).concat(
      ...e.map((t) => T(t) ? gt(t) : t)
    );
  },
  entries() {
    return Ln(this, "entries", (e) => (e[1] = Ae(this, e[1]), e));
  },
  every(e, t) {
    return Ke(this, "every", e, t, void 0, arguments);
  },
  filter(e, t) {
    return Ke(
      this,
      "filter",
      e,
      t,
      (n) => n.map((o) => Ae(this, o)),
      arguments
    );
  },
  find(e, t) {
    return Ke(
      this,
      "find",
      e,
      t,
      (n) => Ae(this, n),
      arguments
    );
  },
  findIndex(e, t) {
    return Ke(this, "findIndex", e, t, void 0, arguments);
  },
  findLast(e, t) {
    return Ke(
      this,
      "findLast",
      e,
      t,
      (n) => Ae(this, n),
      arguments
    );
  },
  findLastIndex(e, t) {
    return Ke(this, "findLastIndex", e, t, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(e, t) {
    return Ke(this, "forEach", e, t, void 0, arguments);
  },
  includes(...e) {
    return Un(this, "includes", e);
  },
  indexOf(...e) {
    return Un(this, "indexOf", e);
  },
  join(e) {
    return gt(this).join(e);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...e) {
    return Un(this, "lastIndexOf", e);
  },
  map(e, t) {
    return Ke(this, "map", e, t, void 0, arguments);
  },
  pop() {
    return Ct(this, "pop");
  },
  push(...e) {
    return Ct(this, "push", e);
  },
  reduce(e, ...t) {
    return Bo(this, "reduce", e, t);
  },
  reduceRight(e, ...t) {
    return Bo(this, "reduceRight", e, t);
  },
  shift() {
    return Ct(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(e, t) {
    return Ke(this, "some", e, t, void 0, arguments);
  },
  splice(...e) {
    return Ct(this, "splice", e);
  },
  toReversed() {
    return gt(this).toReversed();
  },
  toSorted(e) {
    return gt(this).toSorted(e);
  },
  toSpliced(...e) {
    return gt(this).toSpliced(...e);
  },
  unshift(...e) {
    return Ct(this, "unshift", e);
  },
  values() {
    return Ln(this, "values", (e) => Ae(this, e));
  }
};
function Ln(e, t, n) {
  const o = yo(e), s = o[t]();
  return o !== e && !/* @__PURE__ */ de(e) && (s._next = s.next, s.next = () => {
    const r = s._next();
    return r.done || (r.value = n(r.value)), r;
  }), s;
}
const di = Array.prototype;
function Ke(e, t, n, o, s, r) {
  const i = yo(e), c = i !== e && !/* @__PURE__ */ de(e), f = i[t];
  if (f !== di[t]) {
    const a = f.apply(e, r);
    return c ? Ge(a) : a;
  }
  let d = n;
  i !== e && (c ? d = function(a, m) {
    return n.call(this, Ae(e, a), m, e);
  } : n.length > 2 && (d = function(a, m) {
    return n.call(this, a, m, e);
  }));
  const p = f.call(i, d, o);
  return c && s ? s(p) : p;
}
function Bo(e, t, n, o) {
  const s = yo(e), r = s !== e && !/* @__PURE__ */ de(e);
  let i = n, c = !1;
  s !== e && (r ? (c = o.length === 0, i = function(d, p, a) {
    return c && (c = !1, d = Ae(e, d)), n.call(this, d, Ae(e, p), a, e);
  }) : n.length > 3 && (i = function(d, p, a) {
    return n.call(this, d, p, a, e);
  }));
  const f = s[t](i, ...o);
  return c ? Ae(e, f) : f;
}
function Un(e, t, n) {
  const o = /* @__PURE__ */ I(e);
  Z(o, "iterate", Ut);
  const s = o[t](...n);
  return (s === -1 || s === !1) && /* @__PURE__ */ _n(n[0]) ? (n[0] = /* @__PURE__ */ I(n[0]), o[t](...n)) : s;
}
function Ct(e, t, n = []) {
  De(), vo();
  const o = (/* @__PURE__ */ I(e))[t].apply(e, n);
  return Eo(), we(), o;
}
const hi = /* @__PURE__ */ Je("__proto__,__v_isRef,__isVue"), Bs = new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((e) => e !== "arguments" && e !== "caller").map((e) => Symbol[e]).filter(je)
);
function gi(e) {
  je(e) || (e = String(e));
  const t = /* @__PURE__ */ I(this);
  return Z(t, "has", e), t.hasOwnProperty(e);
}
class ks {
  constructor(t = !1, n = !1) {
    this._isReadonly = t, this._isShallow = n;
  }
  get(t, n, o) {
    if (n === "__v_skip") return t.__v_skip;
    const s = this._isReadonly, r = this._isShallow;
    if (n === "__v_isReactive")
      return !s;
    if (n === "__v_isReadonly")
      return s;
    if (n === "__v_isShallow")
      return r;
    if (n === "__v_raw")
      return o === (s ? r ? Xs : zs : r ? Ys : Js).get(t) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(t) === Object.getPrototypeOf(o) ? t : void 0;
    const i = T(t);
    if (!s) {
      let f;
      if (i && (f = pi[n]))
        return f;
      if (n === "hasOwnProperty")
        return gi;
    }
    const c = Reflect.get(
      t,
      n,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      /* @__PURE__ */ z(t) ? t : o
    );
    if ((je(n) ? Bs.has(n) : hi(n)) || (s || Z(t, "get", n), r))
      return c;
    if (/* @__PURE__ */ z(c)) {
      const f = i && ho(n) ? c : c.value;
      return s && L(f) ? /* @__PURE__ */ Qn(f) : f;
    }
    return L(c) ? s ? /* @__PURE__ */ Qn(c) : /* @__PURE__ */ Oo(c) : c;
  }
}
class qs extends ks {
  constructor(t = !1) {
    super(!1, t);
  }
  set(t, n, o, s) {
    let r = t[n];
    const i = T(t) && ho(n);
    if (!this._isShallow) {
      const d = /* @__PURE__ */ He(r);
      if (!/* @__PURE__ */ de(o) && !/* @__PURE__ */ He(o) && (r = /* @__PURE__ */ I(r), o = /* @__PURE__ */ I(o)), !i && /* @__PURE__ */ z(r) && !/* @__PURE__ */ z(o))
        return d ? (process.env.NODE_ENV !== "production" && Oe(
          `Set operation on key "${String(n)}" failed: target is readonly.`,
          t[n]
        ), !0) : (r.value = o, !0);
    }
    const c = i ? Number(n) < t.length : j(t, n), f = Reflect.set(
      t,
      n,
      o,
      /* @__PURE__ */ z(t) ? t : s
    );
    return t === /* @__PURE__ */ I(s) && (c ? Ie(o, r) && Me(t, "set", n, o, r) : Me(t, "add", n, o)), f;
  }
  deleteProperty(t, n) {
    const o = j(t, n), s = t[n], r = Reflect.deleteProperty(t, n);
    return r && o && Me(t, "delete", n, void 0, s), r;
  }
  has(t, n) {
    const o = Reflect.has(t, n);
    return (!je(n) || !Bs.has(n)) && Z(t, "has", n), o;
  }
  ownKeys(t) {
    return Z(
      t,
      "iterate",
      T(t) ? "length" : lt
    ), Reflect.ownKeys(t);
  }
}
class Gs extends ks {
  constructor(t = !1) {
    super(!0, t);
  }
  set(t, n) {
    return process.env.NODE_ENV !== "production" && Oe(
      `Set operation on key "${String(n)}" failed: target is readonly.`,
      t
    ), !0;
  }
  deleteProperty(t, n) {
    return process.env.NODE_ENV !== "production" && Oe(
      `Delete operation on key "${String(n)}" failed: target is readonly.`,
      t
    ), !0;
  }
}
const mi = /* @__PURE__ */ new qs(), _i = /* @__PURE__ */ new Gs(), vi = /* @__PURE__ */ new qs(!0), Ei = /* @__PURE__ */ new Gs(!0), Zn = (e) => e, nn = (e) => Reflect.getPrototypeOf(e);
function Ni(e, t, n) {
  return function(...o) {
    const s = this.__v_raw, r = /* @__PURE__ */ I(s), i = ct(r), c = e === "entries" || e === Symbol.iterator && i, f = e === "keys" && i, d = s[e](...o), p = n ? Zn : t ? Kt : Ge;
    return !t && Z(
      r,
      "iterate",
      f ? Xn : lt
    ), Y(
      // inheriting all iterator properties
      Object.create(d),
      {
        // iterator protocol
        next() {
          const { value: a, done: m } = d.next();
          return m ? { value: a, done: m } : {
            value: c ? [p(a[0]), p(a[1])] : p(a),
            done: m
          };
        }
      }
    );
  };
}
function on(e) {
  return function(...t) {
    if (process.env.NODE_ENV !== "production") {
      const n = t[0] ? `on key "${t[0]}" ` : "";
      Oe(
        `${Sn(e)} operation ${n}failed: target is readonly.`,
        /* @__PURE__ */ I(this)
      );
    }
    return e === "delete" ? !1 : e === "clear" ? void 0 : this;
  };
}
function bi(e, t) {
  const n = {
    get(s) {
      const r = this.__v_raw, i = /* @__PURE__ */ I(r), c = /* @__PURE__ */ I(s);
      e || (Ie(s, c) && Z(i, "get", s), Z(i, "get", c));
      const { has: f } = nn(i), d = t ? Zn : e ? Kt : Ge;
      if (f.call(i, s))
        return d(r.get(s));
      if (f.call(i, c))
        return d(r.get(c));
      r !== i && r.get(s);
    },
    get size() {
      const s = this.__v_raw;
      return !e && Z(/* @__PURE__ */ I(s), "iterate", lt), s.size;
    },
    has(s) {
      const r = this.__v_raw, i = /* @__PURE__ */ I(r), c = /* @__PURE__ */ I(s);
      return e || (Ie(s, c) && Z(i, "has", s), Z(i, "has", c)), s === c ? r.has(s) : r.has(s) || r.has(c);
    },
    forEach(s, r) {
      const i = this, c = i.__v_raw, f = /* @__PURE__ */ I(c), d = t ? Zn : e ? Kt : Ge;
      return !e && Z(f, "iterate", lt), c.forEach((p, a) => s.call(r, d(p), d(a), i));
    }
  };
  return Y(
    n,
    e ? {
      add: on("add"),
      set: on("set"),
      delete: on("delete"),
      clear: on("clear")
    } : {
      add(s) {
        const r = /* @__PURE__ */ I(this), i = nn(r), c = /* @__PURE__ */ I(s), f = !t && !/* @__PURE__ */ de(s) && !/* @__PURE__ */ He(s) ? c : s;
        return i.has.call(r, f) || Ie(s, f) && i.has.call(r, s) || Ie(c, f) && i.has.call(r, c) || (r.add(f), Me(r, "add", f, f)), this;
      },
      set(s, r) {
        !t && !/* @__PURE__ */ de(r) && !/* @__PURE__ */ He(r) && (r = /* @__PURE__ */ I(r));
        const i = /* @__PURE__ */ I(this), { has: c, get: f } = nn(i);
        let d = c.call(i, s);
        d ? process.env.NODE_ENV !== "production" && ko(i, c, s) : (s = /* @__PURE__ */ I(s), d = c.call(i, s));
        const p = f.call(i, s);
        return i.set(s, r), d ? Ie(r, p) && Me(i, "set", s, r, p) : Me(i, "add", s, r), this;
      },
      delete(s) {
        const r = /* @__PURE__ */ I(this), { has: i, get: c } = nn(r);
        let f = i.call(r, s);
        f ? process.env.NODE_ENV !== "production" && ko(r, i, s) : (s = /* @__PURE__ */ I(s), f = i.call(r, s));
        const d = c ? c.call(r, s) : void 0, p = r.delete(s);
        return f && Me(r, "delete", s, void 0, d), p;
      },
      clear() {
        const s = /* @__PURE__ */ I(this), r = s.size !== 0, i = process.env.NODE_ENV !== "production" ? ct(s) ? new Map(s) : new Set(s) : void 0, c = s.clear();
        return r && Me(
          s,
          "clear",
          void 0,
          void 0,
          i
        ), c;
      }
    }
  ), [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ].forEach((s) => {
    n[s] = Ni(s, e, t);
  }), n;
}
function Cn(e, t) {
  const n = bi(e, t);
  return (o, s, r) => s === "__v_isReactive" ? !e : s === "__v_isReadonly" ? e : s === "__v_raw" ? o : Reflect.get(
    j(n, s) && s in o ? n : o,
    s,
    r
  );
}
const yi = {
  get: /* @__PURE__ */ Cn(!1, !1)
}, Oi = {
  get: /* @__PURE__ */ Cn(!1, !0)
}, Di = {
  get: /* @__PURE__ */ Cn(!0, !1)
}, wi = {
  get: /* @__PURE__ */ Cn(!0, !0)
};
function ko(e, t, n) {
  const o = /* @__PURE__ */ I(n);
  if (o !== n && t.call(e, o)) {
    const s = po(e);
    Oe(
      `Reactive ${s} contains both the raw and reactive versions of the same object${s === "Map" ? " as keys" : ""}, which can lead to inconsistencies. Avoid differentiating between the raw and reactive versions of an object and only use the reactive version if possible.`
    );
  }
}
const Js = /* @__PURE__ */ new WeakMap(), Ys = /* @__PURE__ */ new WeakMap(), zs = /* @__PURE__ */ new WeakMap(), Xs = /* @__PURE__ */ new WeakMap();
function xi(e) {
  switch (e) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
function Vi(e) {
  return e.__v_skip || !Object.isExtensible(e) ? 0 : xi(po(e));
}
// @__NO_SIDE_EFFECTS__
function Oo(e) {
  return /* @__PURE__ */ He(e) ? e : Tn(
    e,
    !1,
    mi,
    yi,
    Js
  );
}
// @__NO_SIDE_EFFECTS__
function Si(e) {
  return Tn(
    e,
    !1,
    vi,
    Oi,
    Ys
  );
}
// @__NO_SIDE_EFFECTS__
function Qn(e) {
  return Tn(
    e,
    !0,
    _i,
    Di,
    zs
  );
}
// @__NO_SIDE_EFFECTS__
function Re(e) {
  return Tn(
    e,
    !0,
    Ei,
    wi,
    Xs
  );
}
function Tn(e, t, n, o, s) {
  if (!L(e))
    return process.env.NODE_ENV !== "production" && Oe(
      `value cannot be made ${t ? "readonly" : "reactive"}: ${String(
        e
      )}`
    ), e;
  if (e.__v_raw && !(t && e.__v_isReactive))
    return e;
  const r = Vi(e);
  if (r === 0)
    return e;
  const i = s.get(e);
  if (i)
    return i;
  const c = new Proxy(
    e,
    r === 2 ? o : n
  );
  return s.set(e, c), c;
}
// @__NO_SIDE_EFFECTS__
function ft(e) {
  return /* @__PURE__ */ He(e) ? /* @__PURE__ */ ft(e.__v_raw) : !!(e && e.__v_isReactive);
}
// @__NO_SIDE_EFFECTS__
function He(e) {
  return !!(e && e.__v_isReadonly);
}
// @__NO_SIDE_EFFECTS__
function de(e) {
  return !!(e && e.__v_isShallow);
}
// @__NO_SIDE_EFFECTS__
function _n(e) {
  return e ? !!e.__v_raw : !1;
}
// @__NO_SIDE_EFFECTS__
function I(e) {
  const t = e && e.__v_raw;
  return t ? /* @__PURE__ */ I(t) : e;
}
function Ci(e) {
  return !j(e, "__v_skip") && Object.isExtensible(e) && mn(e, "__v_skip", !0), e;
}
const Ge = (e) => L(e) ? /* @__PURE__ */ Oo(e) : e, Kt = (e) => L(e) ? /* @__PURE__ */ Qn(e) : e;
// @__NO_SIDE_EFFECTS__
function z(e) {
  return e ? e.__v_isRef === !0 : !1;
}
// @__NO_SIDE_EFFECTS__
function Ti(e) {
  return $i(e, !1);
}
function $i(e, t) {
  return /* @__PURE__ */ z(e) ? e : new Ai(e, t);
}
class Ai {
  constructor(t, n) {
    this.dep = new bo(), this.__v_isRef = !0, this.__v_isShallow = !1, this._rawValue = n ? t : /* @__PURE__ */ I(t), this._value = n ? t : Ge(t), this.__v_isShallow = n;
  }
  get value() {
    return process.env.NODE_ENV !== "production" ? this.dep.track({
      target: this,
      type: "get",
      key: "value"
    }) : this.dep.track(), this._value;
  }
  set value(t) {
    const n = this._rawValue, o = this.__v_isShallow || /* @__PURE__ */ de(t) || /* @__PURE__ */ He(t);
    t = o ? t : /* @__PURE__ */ I(t), Ie(t, n) && (this._rawValue = t, this._value = o ? t : Ge(t), process.env.NODE_ENV !== "production" ? this.dep.trigger({
      target: this,
      type: "set",
      key: "value",
      newValue: t,
      oldValue: n
    }) : this.dep.trigger());
  }
}
function Pi(e) {
  return /* @__PURE__ */ z(e) ? e.value : e;
}
const Ii = {
  get: (e, t, n) => t === "__v_raw" ? e : Pi(Reflect.get(e, t, n)),
  set: (e, t, n, o) => {
    const s = e[t];
    return /* @__PURE__ */ z(s) && !/* @__PURE__ */ z(n) ? (s.value = n, !0) : Reflect.set(e, t, n, o);
  }
};
function Zs(e) {
  return /* @__PURE__ */ ft(e) ? e : new Proxy(e, Ii);
}
class Mi {
  constructor(t, n, o) {
    this.fn = t, this.setter = n, this._value = void 0, this.dep = new bo(this), this.__v_isRef = !0, this.deps = void 0, this.depsTail = void 0, this.flags = 16, this.globalVersion = Lt - 1, this.next = void 0, this.effect = this, this.__v_isReadonly = !n, this.isSSR = o;
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags |= 16, !(this.flags & 8) && // avoid infinite self recursion
    K !== this)
      return js(this, !0), !0;
    process.env.NODE_ENV;
  }
  get value() {
    const t = process.env.NODE_ENV !== "production" ? this.dep.track({
      target: this,
      type: "get",
      key: "value"
    }) : this.dep.track();
    return Us(this), t && (t.version = this.dep.version), this._value;
  }
  set value(t) {
    this.setter ? this.setter(t) : process.env.NODE_ENV !== "production" && Oe("Write operation failed: computed value is readonly");
  }
}
// @__NO_SIDE_EFFECTS__
function Ri(e, t, n = !1) {
  let o, s;
  $(e) ? o = e : (o = e.get, s = e.set);
  const r = new Mi(o, s, n);
  return process.env.NODE_ENV, r;
}
const sn = {}, vn = /* @__PURE__ */ new WeakMap();
let it;
function Fi(e, t = !1, n = it) {
  if (n) {
    let o = vn.get(n);
    o || vn.set(n, o = []), o.push(e);
  } else process.env.NODE_ENV !== "production" && !t && Oe(
    "onWatcherCleanup() was called when there was no active watcher to associate with."
  );
}
function ji(e, t, n = B) {
  const { immediate: o, deep: s, once: r, scheduler: i, augmentJob: c, call: f } = n, d = (S) => {
    (n.onWarn || Oe)(
      "Invalid watch source: ",
      S,
      "A watch source can only be a getter/effect function, a ref, a reactive object, or an array of these types."
    );
  }, p = (S) => s ? S : /* @__PURE__ */ de(S) || s === !1 || s === 0 ? et(S, 1) : et(S);
  let a, m, w, A, x = !1, J = !1;
  if (/* @__PURE__ */ z(e) ? (m = () => e.value, x = /* @__PURE__ */ de(e)) : /* @__PURE__ */ ft(e) ? (m = () => p(e), x = !0) : T(e) ? (J = !0, x = e.some((S) => /* @__PURE__ */ ft(S) || /* @__PURE__ */ de(S)), m = () => e.map((S) => {
    if (/* @__PURE__ */ z(S))
      return S.value;
    if (/* @__PURE__ */ ft(S))
      return p(S);
    if ($(S))
      return f ? f(S, 2) : S();
    process.env.NODE_ENV !== "production" && d(S);
  })) : $(e) ? t ? m = f ? () => f(e, 2) : e : m = () => {
    if (w) {
      De();
      try {
        w();
      } finally {
        we();
      }
    }
    const S = it;
    it = a;
    try {
      return f ? f(e, 3, [A]) : e(A);
    } finally {
      it = S;
    }
  } : (m = Q, process.env.NODE_ENV !== "production" && d(e)), t && s) {
    const S = m, ee = s === !0 ? 1 / 0 : s;
    m = () => et(S(), ee);
  }
  const q = fi(), U = () => {
    a.stop(), q && q.active && uo(q.effects, a);
  };
  if (r && t) {
    const S = t;
    t = (...ee) => {
      S(...ee), U();
    };
  }
  let H = J ? new Array(e.length).fill(sn) : sn;
  const he = (S) => {
    if (!(!(a.flags & 1) || !a.dirty && !S))
      if (t) {
        const ee = a.run();
        if (s || x || (J ? ee.some((_e, te) => Ie(_e, H[te])) : Ie(ee, H))) {
          w && w();
          const _e = it;
          it = a;
          try {
            const te = [
              ee,
              // pass undefined as the old value when it's changed for the first time
              H === sn ? void 0 : J && H[0] === sn ? [] : H,
              A
            ];
            H = ee, f ? f(t, 3, te) : (
              // @ts-expect-error
              t(...te)
            );
          } finally {
            it = _e;
          }
        }
      } else
        a.run();
  };
  return c && c(he), a = new Rs(m), a.scheduler = i ? () => i(he, !1) : he, A = (S) => Fi(S, !1, a), w = a.onStop = () => {
    const S = vn.get(a);
    if (S) {
      if (f)
        f(S, 4);
      else
        for (const ee of S) ee();
      vn.delete(a);
    }
  }, process.env.NODE_ENV !== "production" && (a.onTrack = n.onTrack, a.onTrigger = n.onTrigger), t ? o ? he(!0) : H = a.run() : i ? i(he.bind(null, !0), !0) : a.run(), U.pause = a.pause.bind(a), U.resume = a.resume.bind(a), U.stop = U, U;
}
function et(e, t = 1 / 0, n) {
  if (t <= 0 || !L(e) || e.__v_skip || (n = n || /* @__PURE__ */ new Map(), (n.get(e) || 0) >= t))
    return e;
  if (n.set(e, t), t--, /* @__PURE__ */ z(e))
    et(e.value, t, n);
  else if (T(e))
    for (let o = 0; o < e.length; o++)
      et(e[o], t, n);
  else if (Cs(e) || ct(e))
    e.forEach((o) => {
      et(o, t, n);
    });
  else if ($s(e)) {
    for (const o in e)
      et(e[o], t, n);
    for (const o of Object.getOwnPropertySymbols(e))
      Object.prototype.propertyIsEnumerable.call(e, o) && et(e[o], t, n);
  }
  return e;
}
/**
* @vue/runtime-core v3.5.30
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
const ut = [];
function cn(e) {
  ut.push(e);
}
function ln() {
  ut.pop();
}
let Kn = !1;
function y(e, ...t) {
  if (Kn) return;
  Kn = !0, De();
  const n = ut.length ? ut[ut.length - 1].component : null, o = n && n.appContext.config.warnHandler, s = Hi();
  if (o)
    Ot(
      o,
      n,
      11,
      [
        // eslint-disable-next-line no-restricted-syntax
        e + t.map((r) => {
          var i, c;
          return (c = (i = r.toString) == null ? void 0 : i.call(r)) != null ? c : JSON.stringify(r);
        }).join(""),
        n && n.proxy,
        s.map(
          ({ vnode: r }) => `at <${Qt(n, r.type)}>`
        ).join(`
`),
        s
      ]
    );
  else {
    const r = [`[Vue warn]: ${e}`, ...t];
    s.length && r.push(`
`, ...Li(s)), console.warn(...r);
  }
  we(), Kn = !1;
}
function Hi() {
  let e = ut[ut.length - 1];
  if (!e)
    return [];
  const t = [];
  for (; e; ) {
    const n = t[0];
    n && n.vnode === e ? n.recurseCount++ : t.push({
      vnode: e,
      recurseCount: 0
    });
    const o = e.component && e.component.parent;
    e = o && o.vnode;
  }
  return t;
}
function Li(e) {
  const t = [];
  return e.forEach((n, o) => {
    t.push(...o === 0 ? [] : [`
`], ...Ui(n));
  }), t;
}
function Ui({ vnode: e, recurseCount: t }) {
  const n = t > 0 ? `... (${t} recursive calls)` : "", o = e.component ? e.component.parent == null : !1, s = ` at <${Qt(
    e.component,
    e.type,
    o
  )}`, r = ">" + n;
  return e.props ? [s, ...Ki(e.props), r] : [s + r];
}
function Ki(e) {
  const t = [], n = Object.keys(e);
  return n.slice(0, 3).forEach((o) => {
    t.push(...Qs(o, e[o]));
  }), n.length > 3 && t.push(" ..."), t;
}
function Qs(e, t, n) {
  return G(t) ? (t = JSON.stringify(t), n ? t : [`${e}=${t}`]) : typeof t == "number" || typeof t == "boolean" || t == null ? n ? t : [`${e}=${t}`] : /* @__PURE__ */ z(t) ? (t = Qs(e, /* @__PURE__ */ I(t.value), !0), n ? t : [`${e}=Ref<`, t, ">"]) : $(t) ? [`${e}=fn${t.name ? `<${t.name}>` : ""}`] : (t = /* @__PURE__ */ I(t), n ? t : [`${e}=`, t]);
}
const Do = {
  sp: "serverPrefetch hook",
  bc: "beforeCreate hook",
  c: "created hook",
  bm: "beforeMount hook",
  m: "mounted hook",
  bu: "beforeUpdate hook",
  u: "updated",
  bum: "beforeUnmount hook",
  um: "unmounted hook",
  a: "activated hook",
  da: "deactivated hook",
  ec: "errorCaptured hook",
  rtc: "renderTracked hook",
  rtg: "renderTriggered hook",
  0: "setup function",
  1: "render function",
  2: "watcher getter",
  3: "watcher callback",
  4: "watcher cleanup function",
  5: "native event handler",
  6: "component event handler",
  7: "vnode hook",
  8: "directive hook",
  9: "transition hook",
  10: "app errorHandler",
  11: "app warnHandler",
  12: "ref function",
  13: "async component loader",
  14: "scheduler flush",
  15: "component update",
  16: "app unmount cleanup function"
};
function Ot(e, t, n, o) {
  try {
    return o ? e(...o) : e();
  } catch (s) {
    Yt(s, t, n);
  }
}
function Le(e, t, n, o) {
  if ($(e)) {
    const s = Ot(e, t, n, o);
    return s && ao(s) && s.catch((r) => {
      Yt(r, t, n);
    }), s;
  }
  if (T(e)) {
    const s = [];
    for (let r = 0; r < e.length; r++)
      s.push(Le(e[r], t, n, o));
    return s;
  } else process.env.NODE_ENV !== "production" && y(
    `Invalid value type passed to callWithAsyncErrorHandling(): ${typeof e}`
  );
}
function Yt(e, t, n, o = !0) {
  const s = t ? t.vnode : null, { errorHandler: r, throwUnhandledErrorInProduction: i } = t && t.appContext.config || B;
  if (t) {
    let c = t.parent;
    const f = t.proxy, d = process.env.NODE_ENV !== "production" ? Do[n] : `https://vuejs.org/error-reference/#runtime-${n}`;
    for (; c; ) {
      const p = c.ec;
      if (p) {
        for (let a = 0; a < p.length; a++)
          if (p[a](e, f, d) === !1)
            return;
      }
      c = c.parent;
    }
    if (r) {
      De(), Ot(r, null, 10, [
        e,
        f,
        d
      ]), we();
      return;
    }
  }
  Wi(e, n, s, o, i);
}
function Wi(e, t, n, o = !0, s = !1) {
  if (process.env.NODE_ENV !== "production") {
    const r = Do[t];
    if (n && cn(n), y(`Unhandled error${r ? ` during execution of ${r}` : ""}`), n && ln(), o)
      throw e;
    console.error(e);
  } else {
    if (s)
      throw e;
    console.error(e);
  }
}
const re = [];
let $e = -1;
const Nt = [];
let Qe = null, vt = 0;
const er = /* @__PURE__ */ Promise.resolve();
let En = null;
const Bi = 100;
function ki(e) {
  const t = En || er;
  return e ? t.then(this ? e.bind(this) : e) : t;
}
function qi(e) {
  let t = $e + 1, n = re.length;
  for (; t < n; ) {
    const o = t + n >>> 1, s = re[o], r = Wt(s);
    r < e || r === e && s.flags & 2 ? t = o + 1 : n = o;
  }
  return t;
}
function $n(e) {
  if (!(e.flags & 1)) {
    const t = Wt(e), n = re[re.length - 1];
    !n || // fast path when the job id is larger than the tail
    !(e.flags & 2) && t >= Wt(n) ? re.push(e) : re.splice(qi(t), 0, e), e.flags |= 1, tr();
  }
}
function tr() {
  En || (En = er.then(sr));
}
function nr(e) {
  T(e) ? Nt.push(...e) : Qe && e.id === -1 ? Qe.splice(vt + 1, 0, e) : e.flags & 1 || (Nt.push(e), e.flags |= 1), tr();
}
function qo(e, t, n = $e + 1) {
  for (process.env.NODE_ENV !== "production" && (t = t || /* @__PURE__ */ new Map()); n < re.length; n++) {
    const o = re[n];
    if (o && o.flags & 2) {
      if (e && o.id !== e.uid || process.env.NODE_ENV !== "production" && wo(t, o))
        continue;
      re.splice(n, 1), n--, o.flags & 4 && (o.flags &= -2), o(), o.flags & 4 || (o.flags &= -2);
    }
  }
}
function or(e) {
  if (Nt.length) {
    const t = [...new Set(Nt)].sort(
      (n, o) => Wt(n) - Wt(o)
    );
    if (Nt.length = 0, Qe) {
      Qe.push(...t);
      return;
    }
    for (Qe = t, process.env.NODE_ENV !== "production" && (e = e || /* @__PURE__ */ new Map()), vt = 0; vt < Qe.length; vt++) {
      const n = Qe[vt];
      process.env.NODE_ENV !== "production" && wo(e, n) || (n.flags & 4 && (n.flags &= -2), n.flags & 8 || n(), n.flags &= -2);
    }
    Qe = null, vt = 0;
  }
}
const Wt = (e) => e.id == null ? e.flags & 2 ? -1 : 1 / 0 : e.id;
function sr(e) {
  process.env.NODE_ENV !== "production" && (e = e || /* @__PURE__ */ new Map());
  const t = process.env.NODE_ENV !== "production" ? (n) => wo(e, n) : Q;
  try {
    for ($e = 0; $e < re.length; $e++) {
      const n = re[$e];
      if (n && !(n.flags & 8)) {
        if (process.env.NODE_ENV !== "production" && t(n))
          continue;
        n.flags & 4 && (n.flags &= -2), Ot(
          n,
          n.i,
          n.i ? 15 : 14
        ), n.flags & 4 || (n.flags &= -2);
      }
    }
  } finally {
    for (; $e < re.length; $e++) {
      const n = re[$e];
      n && (n.flags &= -2);
    }
    $e = -1, re.length = 0, or(e), En = null, (re.length || Nt.length) && sr(e);
  }
}
function wo(e, t) {
  const n = e.get(t) || 0;
  if (n > Bi) {
    const o = t.i, s = o && Hr(o.type);
    return Yt(
      `Maximum recursive updates exceeded${s ? ` in component <${s}>` : ""}. This means you have a reactive effect that is mutating its own dependencies and thus recursively triggering itself. Possible sources include component template, render function, updated hook or watcher source function.`,
      null,
      10
    ), !0;
  }
  return e.set(t, n + 1), !1;
}
let Fe = !1;
const fn = /* @__PURE__ */ new Map();
process.env.NODE_ENV !== "production" && (Jt().__VUE_HMR_RUNTIME__ = {
  createRecord: Wn(rr),
  rerender: Wn(Yi),
  reload: Wn(zi)
});
const dt = /* @__PURE__ */ new Map();
function Gi(e) {
  const t = e.type.__hmrId;
  let n = dt.get(t);
  n || (rr(t, e.type), n = dt.get(t)), n.instances.add(e);
}
function Ji(e) {
  dt.get(e.type.__hmrId).instances.delete(e);
}
function rr(e, t) {
  return dt.has(e) ? !1 : (dt.set(e, {
    initialDef: Nn(t),
    instances: /* @__PURE__ */ new Set()
  }), !0);
}
function Nn(e) {
  return Lr(e) ? e.__vccOpts : e;
}
function Yi(e, t) {
  const n = dt.get(e);
  n && (n.initialDef.render = t, [...n.instances].forEach((o) => {
    t && (o.render = t, Nn(o.type).render = t), o.renderCache = [], Fe = !0, o.job.flags & 8 || o.update(), Fe = !1;
  }));
}
function zi(e, t) {
  const n = dt.get(e);
  if (!n) return;
  t = Nn(t), Go(n.initialDef, t);
  const o = [...n.instances];
  for (let s = 0; s < o.length; s++) {
    const r = o[s], i = Nn(r.type);
    let c = fn.get(i);
    c || (i !== n.initialDef && Go(i, t), fn.set(i, c = /* @__PURE__ */ new Set())), c.add(r), r.appContext.propsCache.delete(r.type), r.appContext.emitsCache.delete(r.type), r.appContext.optionsCache.delete(r.type), r.ceReload ? (c.add(r), r.ceReload(t.styles), c.delete(r)) : r.parent ? $n(() => {
      r.job.flags & 8 || (Fe = !0, r.parent.update(), Fe = !1, c.delete(r));
    }) : r.appContext.reload ? r.appContext.reload() : typeof window < "u" ? window.location.reload() : console.warn(
      "[HMR] Root or manually mounted instance modified. Full reload required."
    ), r.root.ce && r !== r.root && r.root.ce._removeChildStyle(i);
  }
  nr(() => {
    fn.clear();
  });
}
function Go(e, t) {
  Y(e, t);
  for (const n in e)
    n !== "__file" && !(n in t) && delete e[n];
}
function Wn(e) {
  return (t, n) => {
    try {
      return e(t, n);
    } catch (o) {
      console.error(o), console.warn(
        "[HMR] Something went wrong during Vue component hot-reload. Full reload required."
      );
    }
  };
}
let Ne, At = [], eo = !1;
function zt(e, ...t) {
  Ne ? Ne.emit(e, ...t) : eo || At.push({ event: e, args: t });
}
function xo(e, t) {
  var n, o;
  Ne = e, Ne ? (Ne.enabled = !0, At.forEach(({ event: s, args: r }) => Ne.emit(s, ...r)), At = []) : /* handle late devtools injection - only do this if we are in an actual */ /* browser environment to avoid the timer handle stalling test runner exit */ /* (#4815) */ typeof window < "u" && // some envs mock window but not fully
  window.HTMLElement && // also exclude jsdom
  // eslint-disable-next-line no-restricted-syntax
  !((o = (n = window.navigator) == null ? void 0 : n.userAgent) != null && o.includes("jsdom")) ? ((t.__VUE_DEVTOOLS_HOOK_REPLAY__ = t.__VUE_DEVTOOLS_HOOK_REPLAY__ || []).push((r) => {
    xo(r, t);
  }), setTimeout(() => {
    Ne || (t.__VUE_DEVTOOLS_HOOK_REPLAY__ = null, eo = !0, At = []);
  }, 3e3)) : (eo = !0, At = []);
}
function Xi(e, t) {
  zt("app:init", e, t, {
    Fragment: Pe,
    Text: Xt,
    Comment: ye,
    Static: pn
  });
}
function Zi(e) {
  zt("app:unmount", e);
}
const Qi = /* @__PURE__ */ Vo(
  "component:added"
  /* COMPONENT_ADDED */
), ir = /* @__PURE__ */ Vo(
  "component:updated"
  /* COMPONENT_UPDATED */
), ec = /* @__PURE__ */ Vo(
  "component:removed"
  /* COMPONENT_REMOVED */
), tc = (e) => {
  Ne && typeof Ne.cleanupBuffer == "function" && // remove the component if it wasn't buffered
  !Ne.cleanupBuffer(e) && ec(e);
};
// @__NO_SIDE_EFFECTS__
function Vo(e) {
  return (t) => {
    zt(
      e,
      t.appContext.app,
      t.uid,
      t.parent ? t.parent.uid : void 0,
      t
    );
  };
}
const nc = /* @__PURE__ */ cr(
  "perf:start"
  /* PERFORMANCE_START */
), oc = /* @__PURE__ */ cr(
  "perf:end"
  /* PERFORMANCE_END */
);
function cr(e) {
  return (t, n, o) => {
    zt(e, t.appContext.app, t.uid, t, n, o);
  };
}
function sc(e, t, n) {
  zt(
    "component:emit",
    e.appContext.app,
    e,
    t,
    n
  );
}
let ge = null, lr = null;
function bn(e) {
  const t = ge;
  return ge = e, lr = e && e.type.__scopeId || null, t;
}
function rc(e, t = ge, n) {
  if (!t || e._n)
    return e;
  const o = (...s) => {
    o._d && ls(-1);
    const r = bn(t);
    let i;
    try {
      i = e(...s);
    } finally {
      bn(r), o._d && ls(1);
    }
    return process.env.NODE_ENV !== "production" && ir(t), i;
  };
  return o._n = !0, o._c = !0, o._d = !0, o;
}
function fr(e) {
  kr(e) && y("Do not use built-in directive ids as custom directive id: " + e);
}
function ot(e, t, n, o) {
  const s = e.dirs, r = t && t.dirs;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    r && (c.oldValue = r[i].value);
    let f = c.dir[o];
    f && (De(), Le(f, n, 8, [
      e.el,
      c,
      e,
      t
    ]), we());
  }
}
function ic(e, t) {
  if (process.env.NODE_ENV !== "production" && (!X || X.isMounted) && y("provide() can only be used inside setup()."), X) {
    let n = X.provides;
    const o = X.parent && X.parent.provides;
    o === n && (n = X.provides = Object.create(o)), n[e] = t;
  }
}
function un(e, t, n = !1) {
  const o = Rr();
  if (o || bt) {
    let s = bt ? bt._context.provides : o ? o.parent == null || o.ce ? o.vnode.appContext && o.vnode.appContext.provides : o.parent.provides : void 0;
    if (s && e in s)
      return s[e];
    if (arguments.length > 1)
      return n && $(t) ? t.call(o && o.proxy) : t;
    process.env.NODE_ENV !== "production" && y(`injection "${String(e)}" not found.`);
  } else process.env.NODE_ENV !== "production" && y("inject() can only be used inside setup() or functional components.");
}
const cc = /* @__PURE__ */ Symbol.for("v-scx"), lc = () => {
  {
    const e = un(cc);
    return e || process.env.NODE_ENV !== "production" && y(
      "Server rendering context not provided. Make sure to only call useSSRContext() conditionally in the server build."
    ), e;
  }
};
function Bn(e, t, n) {
  return process.env.NODE_ENV !== "production" && !$(t) && y(
    "`watch(fn, options?)` signature has been moved to a separate API. Use `watchEffect(fn, options?)` instead. `watch` now only supports `watch(source, cb, options?) signature."
  ), ur(e, t, n);
}
function ur(e, t, n = B) {
  const { immediate: o, deep: s, flush: r, once: i } = n;
  process.env.NODE_ENV !== "production" && !t && (o !== void 0 && y(
    'watch() "immediate" option is only respected when using the watch(source, callback, options?) signature.'
  ), s !== void 0 && y(
    'watch() "deep" option is only respected when using the watch(source, callback, options?) signature.'
  ), i !== void 0 && y(
    'watch() "once" option is only respected when using the watch(source, callback, options?) signature.'
  ));
  const c = Y({}, n);
  process.env.NODE_ENV !== "production" && (c.onWarn = y);
  const f = t && o || !t && r !== "post";
  let d;
  if (kt) {
    if (r === "sync") {
      const w = lc();
      d = w.__watcherHandles || (w.__watcherHandles = []);
    } else if (!f) {
      const w = () => {
      };
      return w.stop = Q, w.resume = Q, w.pause = Q, w;
    }
  }
  const p = X;
  c.call = (w, A, x) => Le(w, p, A, x);
  let a = !1;
  r === "post" ? c.scheduler = (w) => {
    ue(w, p && p.suspense);
  } : r !== "sync" && (a = !0, c.scheduler = (w, A) => {
    A ? w() : $n(w);
  }), c.augmentJob = (w) => {
    t && (w.flags |= 4), a && (w.flags |= 2, p && (w.id = p.uid, w.i = p));
  };
  const m = ji(e, t, c);
  return kt && (d ? d.push(m) : f && m()), m;
}
function fc(e, t, n) {
  const o = this.proxy, s = G(e) ? e.includes(".") ? ar(o, e) : () => o[e] : e.bind(o, o);
  let r;
  $(t) ? r = t : (r = t.handler, n = t);
  const i = Zt(this), c = ur(s, r.bind(o), n);
  return i(), c;
}
function ar(e, t) {
  const n = t.split(".");
  return () => {
    let o = e;
    for (let s = 0; s < n.length && o; s++)
      o = o[n[s]];
    return o;
  };
}
const uc = /* @__PURE__ */ Symbol("_vte"), ac = (e) => e.__isTeleport, pc = /* @__PURE__ */ Symbol("_leaveCb");
function So(e, t) {
  e.shapeFlag & 6 && e.component ? (e.transition = t, So(e.component.subTree, t)) : e.shapeFlag & 128 ? (e.ssContent.transition = t.clone(e.ssContent), e.ssFallback.transition = t.clone(e.ssFallback)) : e.transition = t;
}
// @__NO_SIDE_EFFECTS__
function dc(e, t) {
  return $(e) ? (
    // #8236: extend call and options.name access are considered side-effects
    // by Rollup, so we have to wrap it in a pure-annotated IIFE.
    Y({ name: e.name }, t, { setup: e })
  ) : e;
}
function pr(e) {
  e.ids = [e.ids[0] + e.ids[2]++ + "-", 0, 0];
}
const Jo = /* @__PURE__ */ new WeakSet();
function Yo(e, t) {
  let n;
  return !!((n = Object.getOwnPropertyDescriptor(e, t)) && !n.configurable);
}
const yn = /* @__PURE__ */ new WeakMap();
function Ft(e, t, n, o, s = !1) {
  if (T(e)) {
    e.forEach(
      (x, J) => Ft(
        x,
        t && (T(t) ? t[J] : t),
        n,
        o,
        s
      )
    );
    return;
  }
  if (jt(o) && !s) {
    o.shapeFlag & 512 && o.type.__asyncResolved && o.component.subTree.component && Ft(e, t, n, o.component.subTree);
    return;
  }
  const r = o.shapeFlag & 4 ? Mo(o.component) : o.el, i = s ? null : r, { i: c, r: f } = e;
  if (process.env.NODE_ENV !== "production" && !c) {
    y(
      "Missing ref owner context. ref cannot be used on hoisted vnodes. A vnode with ref must be created inside the render function."
    );
    return;
  }
  const d = t && t.r, p = c.refs === B ? c.refs = {} : c.refs, a = c.setupState, m = /* @__PURE__ */ I(a), w = a === B ? Ss : (x) => process.env.NODE_ENV !== "production" && (j(m, x) && !/* @__PURE__ */ z(m[x]) && y(
    `Template ref "${x}" used on a non-ref value. It will not work in the production build.`
  ), Jo.has(m[x])) || Yo(p, x) ? !1 : j(m, x), A = (x, J) => !(process.env.NODE_ENV !== "production" && Jo.has(x) || J && Yo(p, J));
  if (d != null && d !== f) {
    if (zo(t), G(d))
      p[d] = null, w(d) && (a[d] = null);
    else if (/* @__PURE__ */ z(d)) {
      const x = t;
      A(d, x.k) && (d.value = null), x.k && (p[x.k] = null);
    }
  }
  if ($(f))
    Ot(f, c, 12, [i, p]);
  else {
    const x = G(f), J = /* @__PURE__ */ z(f);
    if (x || J) {
      const q = () => {
        if (e.f) {
          const U = x ? w(f) ? a[f] : p[f] : A(f) || !e.k ? f.value : p[e.k];
          if (s)
            T(U) && uo(U, r);
          else if (T(U))
            U.includes(r) || U.push(r);
          else if (x)
            p[f] = [r], w(f) && (a[f] = p[f]);
          else {
            const H = [r];
            A(f, e.k) && (f.value = H), e.k && (p[e.k] = H);
          }
        } else x ? (p[f] = i, w(f) && (a[f] = i)) : J ? (A(f, e.k) && (f.value = i), e.k && (p[e.k] = i)) : process.env.NODE_ENV !== "production" && y("Invalid template ref type:", f, `(${typeof f})`);
      };
      if (i) {
        const U = () => {
          q(), yn.delete(e);
        };
        U.id = -1, yn.set(e, U), ue(U, n);
      } else
        zo(e), q();
    } else process.env.NODE_ENV !== "production" && y("Invalid template ref type:", f, `(${typeof f})`);
  }
}
function zo(e) {
  const t = yn.get(e);
  t && (t.flags |= 8, yn.delete(e));
}
Jt().requestIdleCallback;
Jt().cancelIdleCallback;
const jt = (e) => !!e.type.__asyncLoader, Co = (e) => e.type.__isKeepAlive;
function hc(e, t) {
  dr(e, "a", t);
}
function gc(e, t) {
  dr(e, "da", t);
}
function dr(e, t, n = X) {
  const o = e.__wdc || (e.__wdc = () => {
    let s = n;
    for (; s; ) {
      if (s.isDeactivated)
        return;
      s = s.parent;
    }
    return e();
  });
  if (An(t, o, n), n) {
    let s = n.parent;
    for (; s && s.parent; )
      Co(s.parent.vnode) && mc(o, t, n, s), s = s.parent;
  }
}
function mc(e, t, n, o) {
  const s = An(
    t,
    e,
    o,
    !0
    /* prepend */
  );
  hr(() => {
    uo(o[t], s);
  }, n);
}
function An(e, t, n = X, o = !1) {
  if (n) {
    const s = n[e] || (n[e] = []), r = t.__weh || (t.__weh = (...i) => {
      De();
      const c = Zt(n), f = Le(t, n, e, i);
      return c(), we(), f;
    });
    return o ? s.unshift(r) : s.push(r), r;
  } else if (process.env.NODE_ENV !== "production") {
    const s = rt(Do[e].replace(/ hook$/, ""));
    y(
      `${s} is called when there is no active component instance to be associated with. Lifecycle injection APIs can only be used during execution of setup(). If you are using async setup(), make sure to register lifecycle hooks before the first await statement.`
    );
  }
}
const Ye = (e) => (t, n = X) => {
  (!kt || e === "sp") && An(e, (...o) => t(...o), n);
}, _c = Ye("bm"), vc = Ye("m"), Ec = Ye(
  "bu"
), Nc = Ye("u"), bc = Ye(
  "bum"
), hr = Ye("um"), yc = Ye(
  "sp"
), Oc = Ye("rtg"), Dc = Ye("rtc");
function wc(e, t = X) {
  An("ec", e, t);
}
const xc = /* @__PURE__ */ Symbol.for("v-ndc"), to = (e) => e ? Fr(e) ? Mo(e) : to(e.parent) : null, at = (
  // Move PURE marker to new line to workaround compiler discarding it
  // due to type annotation
  /* @__PURE__ */ Y(/* @__PURE__ */ Object.create(null), {
    $: (e) => e,
    $el: (e) => e.vnode.el,
    $data: (e) => e.data,
    $props: (e) => process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(e.props) : e.props,
    $attrs: (e) => process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(e.attrs) : e.attrs,
    $slots: (e) => process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(e.slots) : e.slots,
    $refs: (e) => process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(e.refs) : e.refs,
    $parent: (e) => to(e.parent),
    $root: (e) => to(e.root),
    $host: (e) => e.ce,
    $emit: (e) => e.emit,
    $options: (e) => _r(e),
    $forceUpdate: (e) => e.f || (e.f = () => {
      $n(e.update);
    }),
    $nextTick: (e) => e.n || (e.n = ki.bind(e.proxy)),
    $watch: (e) => fc.bind(e)
  })
), To = (e) => e === "_" || e === "$", kn = (e, t) => e !== B && !e.__isScriptSetup && j(e, t), gr = {
  get({ _: e }, t) {
    if (t === "__v_skip")
      return !0;
    const { ctx: n, setupState: o, data: s, props: r, accessCache: i, type: c, appContext: f } = e;
    if (process.env.NODE_ENV !== "production" && t === "__isVue")
      return !0;
    if (t[0] !== "$") {
      const m = i[t];
      if (m !== void 0)
        switch (m) {
          case 1:
            return o[t];
          case 2:
            return s[t];
          case 4:
            return n[t];
          case 3:
            return r[t];
        }
      else {
        if (kn(o, t))
          return i[t] = 1, o[t];
        if (s !== B && j(s, t))
          return i[t] = 2, s[t];
        if (j(r, t))
          return i[t] = 3, r[t];
        if (n !== B && j(n, t))
          return i[t] = 4, n[t];
        no && (i[t] = 0);
      }
    }
    const d = at[t];
    let p, a;
    if (d)
      return t === "$attrs" ? (Z(e.attrs, "get", ""), process.env.NODE_ENV !== "production" && Dn()) : process.env.NODE_ENV !== "production" && t === "$slots" && Z(e, "get", t), d(e);
    if (
      // css module (injected by vue-loader)
      (p = c.__cssModules) && (p = p[t])
    )
      return p;
    if (n !== B && j(n, t))
      return i[t] = 4, n[t];
    if (
      // global properties
      a = f.config.globalProperties, j(a, t)
    )
      return a[t];
    process.env.NODE_ENV !== "production" && ge && (!G(t) || // #1091 avoid internal isRef/isVNode checks on component instance leading
    // to infinite warning loop
    t.indexOf("__v") !== 0) && (s !== B && To(t[0]) && j(s, t) ? y(
      `Property ${JSON.stringify(
        t
      )} must be accessed via $data because it starts with a reserved character ("$" or "_") and is not proxied on the render context.`
    ) : e === ge && y(
      `Property ${JSON.stringify(t)} was accessed during render but is not defined on instance.`
    ));
  },
  set({ _: e }, t, n) {
    const { data: o, setupState: s, ctx: r } = e;
    return kn(s, t) ? (s[t] = n, !0) : process.env.NODE_ENV !== "production" && s.__isScriptSetup && j(s, t) ? (y(`Cannot mutate <script setup> binding "${t}" from Options API.`), !1) : o !== B && j(o, t) ? (o[t] = n, !0) : j(e.props, t) ? (process.env.NODE_ENV !== "production" && y(`Attempting to mutate prop "${t}". Props are readonly.`), !1) : t[0] === "$" && t.slice(1) in e ? (process.env.NODE_ENV !== "production" && y(
      `Attempting to mutate public property "${t}". Properties starting with $ are reserved and readonly.`
    ), !1) : (process.env.NODE_ENV !== "production" && t in e.appContext.config.globalProperties ? Object.defineProperty(r, t, {
      enumerable: !0,
      configurable: !0,
      value: n
    }) : r[t] = n, !0);
  },
  has({
    _: { data: e, setupState: t, accessCache: n, ctx: o, appContext: s, props: r, type: i }
  }, c) {
    let f;
    return !!(n[c] || e !== B && c[0] !== "$" && j(e, c) || kn(t, c) || j(r, c) || j(o, c) || j(at, c) || j(s.config.globalProperties, c) || (f = i.__cssModules) && f[c]);
  },
  defineProperty(e, t, n) {
    return n.get != null ? e._.accessCache[t] = 0 : j(n, "value") && this.set(e, t, n.value, null), Reflect.defineProperty(e, t, n);
  }
};
process.env.NODE_ENV !== "production" && (gr.ownKeys = (e) => (y(
  "Avoid app logic that relies on enumerating keys on a component instance. The keys will be empty in production mode to avoid performance overhead."
), Reflect.ownKeys(e)));
function Vc(e) {
  const t = {};
  return Object.defineProperty(t, "_", {
    configurable: !0,
    enumerable: !1,
    get: () => e
  }), Object.keys(at).forEach((n) => {
    Object.defineProperty(t, n, {
      configurable: !0,
      enumerable: !1,
      get: () => at[n](e),
      // intercepted by the proxy so no need for implementation,
      // but needed to prevent set errors
      set: Q
    });
  }), t;
}
function Sc(e) {
  const {
    ctx: t,
    propsOptions: [n]
  } = e;
  n && Object.keys(n).forEach((o) => {
    Object.defineProperty(t, o, {
      enumerable: !0,
      configurable: !0,
      get: () => e.props[o],
      set: Q
    });
  });
}
function Cc(e) {
  const { ctx: t, setupState: n } = e;
  Object.keys(/* @__PURE__ */ I(n)).forEach((o) => {
    if (!n.__isScriptSetup) {
      if (To(o[0])) {
        y(
          `setup() return property ${JSON.stringify(
            o
          )} should not start with "$" or "_" which are reserved prefixes for Vue internals.`
        );
        return;
      }
      Object.defineProperty(t, o, {
        enumerable: !0,
        configurable: !0,
        get: () => n[o],
        set: Q
      });
    }
  });
}
function Xo(e) {
  return T(e) ? e.reduce(
    (t, n) => (t[n] = null, t),
    {}
  ) : e;
}
function Tc() {
  const e = /* @__PURE__ */ Object.create(null);
  return (t, n) => {
    e[n] ? y(`${t} property "${n}" is already defined in ${e[n]}.`) : e[n] = t;
  };
}
let no = !0;
function $c(e) {
  const t = _r(e), n = e.proxy, o = e.ctx;
  no = !1, t.beforeCreate && Zo(t.beforeCreate, e, "bc");
  const {
    // state
    data: s,
    computed: r,
    methods: i,
    watch: c,
    provide: f,
    inject: d,
    // lifecycle
    created: p,
    beforeMount: a,
    mounted: m,
    beforeUpdate: w,
    updated: A,
    activated: x,
    deactivated: J,
    beforeDestroy: q,
    beforeUnmount: U,
    destroyed: H,
    unmounted: he,
    render: S,
    renderTracked: ee,
    renderTriggered: _e,
    errorCaptured: te,
    serverPrefetch: ie,
    // public API
    expose: Ue,
    inheritAttrs: ze,
    // assets
    components: ve,
    directives: en,
    filters: Ro
  } = t, Xe = process.env.NODE_ENV !== "production" ? Tc() : null;
  if (process.env.NODE_ENV !== "production") {
    const [R] = e.propsOptions;
    if (R)
      for (const M in R)
        Xe("Props", M);
  }
  if (d && Ac(d, o, Xe), i)
    for (const R in i) {
      const M = i[R];
      $(M) ? (process.env.NODE_ENV !== "production" ? Object.defineProperty(o, R, {
        value: M.bind(n),
        configurable: !0,
        enumerable: !0,
        writable: !0
      }) : o[R] = M.bind(n), process.env.NODE_ENV !== "production" && Xe("Methods", R)) : process.env.NODE_ENV !== "production" && y(
        `Method "${R}" has type "${typeof M}" in the component definition. Did you reference the function correctly?`
      );
    }
  if (s) {
    process.env.NODE_ENV !== "production" && !$(s) && y(
      "The data option must be a function. Plain object usage is no longer supported."
    );
    const R = s.call(n, n);
    if (process.env.NODE_ENV !== "production" && ao(R) && y(
      "data() returned a Promise - note data() cannot be async; If you intend to perform data fetching before component renders, use async setup() + <Suspense>."
    ), !L(R))
      process.env.NODE_ENV !== "production" && y("data() should return an object.");
    else if (e.data = /* @__PURE__ */ Oo(R), process.env.NODE_ENV !== "production")
      for (const M in R)
        Xe("Data", M), To(M[0]) || Object.defineProperty(o, M, {
          configurable: !0,
          enumerable: !0,
          get: () => R[M],
          set: Q
        });
  }
  if (no = !0, r)
    for (const R in r) {
      const M = r[R], xe = $(M) ? M.bind(n, n) : $(M.get) ? M.get.bind(n, n) : Q;
      process.env.NODE_ENV !== "production" && xe === Q && y(`Computed property "${R}" has no getter.`);
      const Mn = !$(M) && $(M.set) ? M.set.bind(n) : process.env.NODE_ENV !== "production" ? () => {
        y(
          `Write operation failed: computed property "${R}" is readonly.`
        );
      } : Q, Dt = Cl({
        get: xe,
        set: Mn
      });
      Object.defineProperty(o, R, {
        enumerable: !0,
        configurable: !0,
        get: () => Dt.value,
        set: (ht) => Dt.value = ht
      }), process.env.NODE_ENV !== "production" && Xe("Computed", R);
    }
  if (c)
    for (const R in c)
      mr(c[R], o, n, R);
  if (f) {
    const R = $(f) ? f.call(n) : f;
    Reflect.ownKeys(R).forEach((M) => {
      ic(M, R[M]);
    });
  }
  p && Zo(p, e, "c");
  function ce(R, M) {
    T(M) ? M.forEach((xe) => R(xe.bind(n))) : M && R(M.bind(n));
  }
  if (ce(_c, a), ce(vc, m), ce(Ec, w), ce(Nc, A), ce(hc, x), ce(gc, J), ce(wc, te), ce(Dc, ee), ce(Oc, _e), ce(bc, U), ce(hr, he), ce(yc, ie), T(Ue))
    if (Ue.length) {
      const R = e.exposed || (e.exposed = {});
      Ue.forEach((M) => {
        Object.defineProperty(R, M, {
          get: () => n[M],
          set: (xe) => n[M] = xe,
          enumerable: !0
        });
      });
    } else e.exposed || (e.exposed = {});
  S && e.render === Q && (e.render = S), ze != null && (e.inheritAttrs = ze), ve && (e.components = ve), en && (e.directives = en), ie && pr(e);
}
function Ac(e, t, n = Q) {
  T(e) && (e = oo(e));
  for (const o in e) {
    const s = e[o];
    let r;
    L(s) ? "default" in s ? r = un(
      s.from || o,
      s.default,
      !0
    ) : r = un(s.from || o) : r = un(s), /* @__PURE__ */ z(r) ? Object.defineProperty(t, o, {
      enumerable: !0,
      configurable: !0,
      get: () => r.value,
      set: (i) => r.value = i
    }) : t[o] = r, process.env.NODE_ENV !== "production" && n("Inject", o);
  }
}
function Zo(e, t, n) {
  Le(
    T(e) ? e.map((o) => o.bind(t.proxy)) : e.bind(t.proxy),
    t,
    n
  );
}
function mr(e, t, n, o) {
  let s = o.includes(".") ? ar(n, o) : () => n[o];
  if (G(e)) {
    const r = t[e];
    $(r) ? Bn(s, r) : process.env.NODE_ENV !== "production" && y(`Invalid watch handler specified by key "${e}"`, r);
  } else if ($(e))
    Bn(s, e.bind(n));
  else if (L(e))
    if (T(e))
      e.forEach((r) => mr(r, t, n, o));
    else {
      const r = $(e.handler) ? e.handler.bind(n) : t[e.handler];
      $(r) ? Bn(s, r, e) : process.env.NODE_ENV !== "production" && y(`Invalid watch handler specified by key "${e.handler}"`, r);
    }
  else process.env.NODE_ENV !== "production" && y(`Invalid watch option: "${o}"`, e);
}
function _r(e) {
  const t = e.type, { mixins: n, extends: o } = t, {
    mixins: s,
    optionsCache: r,
    config: { optionMergeStrategies: i }
  } = e.appContext, c = r.get(t);
  let f;
  return c ? f = c : !s.length && !n && !o ? f = t : (f = {}, s.length && s.forEach(
    (d) => On(f, d, i, !0)
  ), On(f, t, i)), L(t) && r.set(t, f), f;
}
function On(e, t, n, o = !1) {
  const { mixins: s, extends: r } = t;
  r && On(e, r, n, !0), s && s.forEach(
    (i) => On(e, i, n, !0)
  );
  for (const i in t)
    if (o && i === "expose")
      process.env.NODE_ENV !== "production" && y(
        '"expose" option is ignored when declared in mixins or extends. It should only be declared in the base component itself.'
      );
    else {
      const c = Pc[i] || n && n[i];
      e[i] = c ? c(e[i], t[i]) : t[i];
    }
  return e;
}
const Pc = {
  data: Qo,
  props: es,
  emits: es,
  // objects
  methods: Pt,
  computed: Pt,
  // lifecycle
  beforeCreate: oe,
  created: oe,
  beforeMount: oe,
  mounted: oe,
  beforeUpdate: oe,
  updated: oe,
  beforeDestroy: oe,
  beforeUnmount: oe,
  destroyed: oe,
  unmounted: oe,
  activated: oe,
  deactivated: oe,
  errorCaptured: oe,
  serverPrefetch: oe,
  // assets
  components: Pt,
  directives: Pt,
  // watch
  watch: Mc,
  // provide / inject
  provide: Qo,
  inject: Ic
};
function Qo(e, t) {
  return t ? e ? function() {
    return Y(
      $(e) ? e.call(this, this) : e,
      $(t) ? t.call(this, this) : t
    );
  } : t : e;
}
function Ic(e, t) {
  return Pt(oo(e), oo(t));
}
function oo(e) {
  if (T(e)) {
    const t = {};
    for (let n = 0; n < e.length; n++)
      t[e[n]] = e[n];
    return t;
  }
  return e;
}
function oe(e, t) {
  return e ? [...new Set([].concat(e, t))] : t;
}
function Pt(e, t) {
  return e ? Y(/* @__PURE__ */ Object.create(null), e, t) : t;
}
function es(e, t) {
  return e ? T(e) && T(t) ? [.../* @__PURE__ */ new Set([...e, ...t])] : Y(
    /* @__PURE__ */ Object.create(null),
    Xo(e),
    Xo(t ?? {})
  ) : t;
}
function Mc(e, t) {
  if (!e) return t;
  if (!t) return e;
  const n = Y(/* @__PURE__ */ Object.create(null), e);
  for (const o in t)
    n[o] = oe(e[o], t[o]);
  return n;
}
function vr() {
  return {
    app: null,
    config: {
      isNativeTag: Ss,
      performance: !1,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: /* @__PURE__ */ Object.create(null),
    optionsCache: /* @__PURE__ */ new WeakMap(),
    propsCache: /* @__PURE__ */ new WeakMap(),
    emitsCache: /* @__PURE__ */ new WeakMap()
  };
}
let Rc = 0;
function Fc(e, t) {
  return function(o, s = null) {
    $(o) || (o = Y({}, o)), s != null && !L(s) && (process.env.NODE_ENV !== "production" && y("root props passed to app.mount() must be an object."), s = null);
    const r = vr(), i = /* @__PURE__ */ new WeakSet(), c = [];
    let f = !1;
    const d = r.app = {
      _uid: Rc++,
      _component: o,
      _props: s,
      _container: null,
      _context: r,
      _instance: null,
      version: ps,
      get config() {
        return r.config;
      },
      set config(p) {
        process.env.NODE_ENV !== "production" && y(
          "app.config cannot be replaced. Modify individual options instead."
        );
      },
      use(p, ...a) {
        return i.has(p) ? process.env.NODE_ENV !== "production" && y("Plugin has already been applied to target app.") : p && $(p.install) ? (i.add(p), p.install(d, ...a)) : $(p) ? (i.add(p), p(d, ...a)) : process.env.NODE_ENV !== "production" && y(
          'A plugin must either be a function or an object with an "install" function.'
        ), d;
      },
      mixin(p) {
        return r.mixins.includes(p) ? process.env.NODE_ENV !== "production" && y(
          "Mixin has already been applied to target app" + (p.name ? `: ${p.name}` : "")
        ) : r.mixins.push(p), d;
      },
      component(p, a) {
        return process.env.NODE_ENV !== "production" && lo(p, r.config), a ? (process.env.NODE_ENV !== "production" && r.components[p] && y(`Component "${p}" has already been registered in target app.`), r.components[p] = a, d) : r.components[p];
      },
      directive(p, a) {
        return process.env.NODE_ENV !== "production" && fr(p), a ? (process.env.NODE_ENV !== "production" && r.directives[p] && y(`Directive "${p}" has already been registered in target app.`), r.directives[p] = a, d) : r.directives[p];
      },
      mount(p, a, m) {
        if (f)
          process.env.NODE_ENV !== "production" && y(
            "App has already been mounted.\nIf you want to remount the same app, move your app creation logic into a factory function and create fresh app instances for each mount - e.g. `const createMyApp = () => createApp(App)`"
          );
        else {
          process.env.NODE_ENV !== "production" && p.__vue_app__ && y(
            "There is already an app instance mounted on the host container.\n If you want to mount another app on the same host container, you need to unmount the previous app by calling `app.unmount()` first."
          );
          const w = d._ceVNode || pt(o, s);
          return w.appContext = r, m === !0 ? m = "svg" : m === !1 && (m = void 0), process.env.NODE_ENV !== "production" && (r.reload = () => {
            const A = nt(w);
            A.el = null, e(A, p, m);
          }), e(w, p, m), f = !0, d._container = p, p.__vue_app__ = d, process.env.NODE_ENV !== "production" && (d._instance = w.component, Xi(d, ps)), Mo(w.component);
        }
      },
      onUnmount(p) {
        process.env.NODE_ENV !== "production" && typeof p != "function" && y(
          `Expected function as first argument to app.onUnmount(), but got ${typeof p}`
        ), c.push(p);
      },
      unmount() {
        f ? (Le(
          c,
          d._instance,
          16
        ), e(null, d._container), process.env.NODE_ENV !== "production" && (d._instance = null, Zi(d)), delete d._container.__vue_app__) : process.env.NODE_ENV !== "production" && y("Cannot unmount an app that is not mounted.");
      },
      provide(p, a) {
        return process.env.NODE_ENV !== "production" && p in r.provides && (j(r.provides, p) ? y(
          `App already provides property with key "${String(p)}". It will be overwritten with the new value.`
        ) : y(
          `App already provides property with key "${String(p)}" inherited from its parent element. It will be overwritten with the new value.`
        )), r.provides[p] = a, d;
      },
      runWithContext(p) {
        const a = bt;
        bt = d;
        try {
          return p();
        } finally {
          bt = a;
        }
      }
    };
    return d;
  };
}
let bt = null;
const jc = (e, t) => t === "modelValue" || t === "model-value" ? e.modelModifiers : e[`${t}Modifiers`] || e[`${pe(t)}Modifiers`] || e[`${tt(t)}Modifiers`];
function Hc(e, t, ...n) {
  if (e.isUnmounted) return;
  const o = e.vnode.props || B;
  if (process.env.NODE_ENV !== "production") {
    const {
      emitsOptions: p,
      propsOptions: [a]
    } = e;
    if (p)
      if (!(t in p))
        (!a || !(rt(pe(t)) in a)) && y(
          `Component emitted event "${t}" but it is neither declared in the emits option nor as an "${rt(pe(t))}" prop.`
        );
      else {
        const m = p[t];
        $(m) && (m(...n) || y(
          `Invalid event arguments: event validation failed for event "${t}".`
        ));
      }
  }
  let s = n;
  const r = t.startsWith("update:"), i = r && jc(o, t.slice(7));
  if (i && (i.trim && (s = n.map((p) => G(p) ? p.trim() : p)), i.number && (s = n.map(Jr))), process.env.NODE_ENV !== "production" && sc(e, t, s), process.env.NODE_ENV !== "production") {
    const p = t.toLowerCase();
    p !== t && o[rt(p)] && y(
      `Event "${p}" is emitted in component ${Qt(
        e,
        e.type
      )} but the handler is registered for "${t}". Note that HTML attributes are case-insensitive and you cannot use v-on to listen to camelCase events when using in-DOM templates. You should probably use "${tt(
        t
      )}" instead of "${t}".`
    );
  }
  let c, f = o[c = rt(t)] || // also try camelCase event handler (#2249)
  o[c = rt(pe(t))];
  !f && r && (f = o[c = rt(tt(t))]), f && Le(
    f,
    e,
    6,
    s
  );
  const d = o[c + "Once"];
  if (d) {
    if (!e.emitted)
      e.emitted = {};
    else if (e.emitted[c])
      return;
    e.emitted[c] = !0, Le(
      d,
      e,
      6,
      s
    );
  }
}
const Lc = /* @__PURE__ */ new WeakMap();
function Er(e, t, n = !1) {
  const o = n ? Lc : t.emitsCache, s = o.get(e);
  if (s !== void 0)
    return s;
  const r = e.emits;
  let i = {}, c = !1;
  if (!$(e)) {
    const f = (d) => {
      const p = Er(d, t, !0);
      p && (c = !0, Y(i, p));
    };
    !n && t.mixins.length && t.mixins.forEach(f), e.extends && f(e.extends), e.mixins && e.mixins.forEach(f);
  }
  return !r && !c ? (L(e) && o.set(e, null), null) : (T(r) ? r.forEach((f) => i[f] = null) : Y(i, r), L(e) && o.set(e, i), i);
}
function Pn(e, t) {
  return !e || !qt(t) ? !1 : (t = t.slice(2).replace(/Once$/, ""), j(e, t[0].toLowerCase() + t.slice(1)) || j(e, tt(t)) || j(e, t));
}
let so = !1;
function Dn() {
  so = !0;
}
function ts(e) {
  const {
    type: t,
    vnode: n,
    proxy: o,
    withProxy: s,
    propsOptions: [r],
    slots: i,
    attrs: c,
    emit: f,
    render: d,
    renderCache: p,
    props: a,
    data: m,
    setupState: w,
    ctx: A,
    inheritAttrs: x
  } = e, J = bn(e);
  let q, U;
  process.env.NODE_ENV !== "production" && (so = !1);
  try {
    if (n.shapeFlag & 4) {
      const S = s || o, ee = process.env.NODE_ENV !== "production" && w.__isScriptSetup ? new Proxy(S, {
        get(_e, te, ie) {
          return y(
            `Property '${String(
              te
            )}' was accessed via 'this'. Avoid using 'this' in templates.`
          ), Reflect.get(_e, te, ie);
        }
      }) : S;
      q = Ee(
        d.call(
          ee,
          S,
          p,
          process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(a) : a,
          w,
          m,
          A
        )
      ), U = c;
    } else {
      const S = t;
      process.env.NODE_ENV !== "production" && c === a && Dn(), q = Ee(
        S.length > 1 ? S(
          process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(a) : a,
          process.env.NODE_ENV !== "production" ? {
            get attrs() {
              return Dn(), /* @__PURE__ */ Re(c);
            },
            slots: i,
            emit: f
          } : { attrs: c, slots: i, emit: f }
        ) : S(
          process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(a) : a,
          null
        )
      ), U = t.props ? c : Uc(c);
    }
  } catch (S) {
    Ht.length = 0, Yt(S, e, 1), q = pt(ye);
  }
  let H = q, he;
  if (process.env.NODE_ENV !== "production" && q.patchFlag > 0 && q.patchFlag & 2048 && ([H, he] = Nr(q)), U && x !== !1) {
    const S = Object.keys(U), { shapeFlag: ee } = H;
    if (S.length) {
      if (ee & 7)
        r && S.some(gn) && (U = Kc(
          U,
          r
        )), H = nt(H, U, !1, !0);
      else if (process.env.NODE_ENV !== "production" && !so && H.type !== ye) {
        const _e = Object.keys(c), te = [], ie = [];
        for (let Ue = 0, ze = _e.length; Ue < ze; Ue++) {
          const ve = _e[Ue];
          qt(ve) ? gn(ve) || te.push(ve[2].toLowerCase() + ve.slice(3)) : ie.push(ve);
        }
        ie.length && y(
          `Extraneous non-props attributes (${ie.join(", ")}) were passed to component but could not be automatically inherited because component renders fragment or text or teleport root nodes.`
        ), te.length && y(
          `Extraneous non-emits event listeners (${te.join(", ")}) were passed to component but could not be automatically inherited because component renders fragment or text root nodes. If the listener is intended to be a component custom event listener only, declare it using the "emits" option.`
        );
      }
    }
  }
  return n.dirs && (process.env.NODE_ENV !== "production" && !ns(H) && y(
    "Runtime directive used on component with non-element root node. The directives will not function as intended."
  ), H = nt(H, null, !1, !0), H.dirs = H.dirs ? H.dirs.concat(n.dirs) : n.dirs), n.transition && (process.env.NODE_ENV !== "production" && !ns(H) && y(
    "Component inside <Transition> renders non-element root node that cannot be animated."
  ), So(H, n.transition)), process.env.NODE_ENV !== "production" && he ? he(H) : q = H, bn(J), q;
}
const Nr = (e) => {
  const t = e.children, n = e.dynamicChildren, o = $o(t, !1);
  if (o) {
    if (process.env.NODE_ENV !== "production" && o.patchFlag > 0 && o.patchFlag & 2048)
      return Nr(o);
  } else return [e, void 0];
  const s = t.indexOf(o), r = n ? n.indexOf(o) : -1, i = (c) => {
    t[s] = c, n && (r > -1 ? n[r] = c : c.patchFlag > 0 && (e.dynamicChildren = [...n, c]));
  };
  return [Ee(o), i];
};
function $o(e, t = !0) {
  let n;
  for (let o = 0; o < e.length; o++) {
    const s = e[o];
    if (In(s)) {
      if (s.type !== ye || s.children === "v-if") {
        if (n)
          return;
        if (n = s, process.env.NODE_ENV !== "production" && t && n.patchFlag > 0 && n.patchFlag & 2048)
          return $o(n.children);
      }
    } else
      return;
  }
  return n;
}
const Uc = (e) => {
  let t;
  for (const n in e)
    (n === "class" || n === "style" || qt(n)) && ((t || (t = {}))[n] = e[n]);
  return t;
}, Kc = (e, t) => {
  const n = {};
  for (const o in e)
    (!gn(o) || !(o.slice(9) in t)) && (n[o] = e[o]);
  return n;
}, ns = (e) => e.shapeFlag & 7 || e.type === ye;
function Wc(e, t, n) {
  const { props: o, children: s, component: r } = e, { props: i, children: c, patchFlag: f } = t, d = r.emitsOptions;
  if (process.env.NODE_ENV !== "production" && (s || c) && Fe || t.dirs || t.transition)
    return !0;
  if (n && f >= 0) {
    if (f & 1024)
      return !0;
    if (f & 16)
      return o ? os(o, i, d) : !!i;
    if (f & 8) {
      const p = t.dynamicProps;
      for (let a = 0; a < p.length; a++) {
        const m = p[a];
        if (br(i, o, m) && !Pn(d, m))
          return !0;
      }
    }
  } else
    return (s || c) && (!c || !c.$stable) ? !0 : o === i ? !1 : o ? i ? os(o, i, d) : !0 : !!i;
  return !1;
}
function os(e, t, n) {
  const o = Object.keys(t);
  if (o.length !== Object.keys(e).length)
    return !0;
  for (let s = 0; s < o.length; s++) {
    const r = o[s];
    if (br(t, e, r) && !Pn(n, r))
      return !0;
  }
  return !1;
}
function br(e, t, n) {
  const o = e[n], s = t[n];
  return n === "style" && L(o) && L(s) ? !_o(o, s) : o !== s;
}
function Bc({ vnode: e, parent: t }, n) {
  for (; t; ) {
    const o = t.subTree;
    if (o.suspense && o.suspense.activeBranch === e && (o.el = e.el), o === e)
      (e = t.vnode).el = n, t = t.parent;
    else
      break;
  }
}
const yr = {}, Or = () => Object.create(yr), Dr = (e) => Object.getPrototypeOf(e) === yr;
function kc(e, t, n, o = !1) {
  const s = {}, r = Or();
  e.propsDefaults = /* @__PURE__ */ Object.create(null), wr(e, t, s, r);
  for (const i in e.propsOptions[0])
    i in s || (s[i] = void 0);
  process.env.NODE_ENV !== "production" && Vr(t || {}, s, e), n ? e.props = o ? s : /* @__PURE__ */ Si(s) : e.type.props ? e.props = s : e.props = r, e.attrs = r;
}
function qc(e) {
  for (; e; ) {
    if (e.type.__hmrId) return !0;
    e = e.parent;
  }
}
function Gc(e, t, n, o) {
  const {
    props: s,
    attrs: r,
    vnode: { patchFlag: i }
  } = e, c = /* @__PURE__ */ I(s), [f] = e.propsOptions;
  let d = !1;
  if (
    // always force full diff in dev
    // - #1942 if hmr is enabled with sfc component
    // - vite#872 non-sfc component used by sfc component
    !(process.env.NODE_ENV !== "production" && qc(e)) && (o || i > 0) && !(i & 16)
  ) {
    if (i & 8) {
      const p = e.vnode.dynamicProps;
      for (let a = 0; a < p.length; a++) {
        let m = p[a];
        if (Pn(e.emitsOptions, m))
          continue;
        const w = t[m];
        if (f)
          if (j(r, m))
            w !== r[m] && (r[m] = w, d = !0);
          else {
            const A = pe(m);
            s[A] = ro(
              f,
              c,
              A,
              w,
              e,
              !1
            );
          }
        else
          w !== r[m] && (r[m] = w, d = !0);
      }
    }
  } else {
    wr(e, t, s, r) && (d = !0);
    let p;
    for (const a in c)
      (!t || // for camelCase
      !j(t, a) && // it's possible the original props was passed in as kebab-case
      // and converted to camelCase (#955)
      ((p = tt(a)) === a || !j(t, p))) && (f ? n && // for camelCase
      (n[a] !== void 0 || // for kebab-case
      n[p] !== void 0) && (s[a] = ro(
        f,
        c,
        a,
        void 0,
        e,
        !0
      )) : delete s[a]);
    if (r !== c)
      for (const a in r)
        (!t || !j(t, a)) && (delete r[a], d = !0);
  }
  d && Me(e.attrs, "set", ""), process.env.NODE_ENV !== "production" && Vr(t || {}, s, e);
}
function wr(e, t, n, o) {
  const [s, r] = e.propsOptions;
  let i = !1, c;
  if (t)
    for (let f in t) {
      if (It(f))
        continue;
      const d = t[f];
      let p;
      s && j(s, p = pe(f)) ? !r || !r.includes(p) ? n[p] = d : (c || (c = {}))[p] = d : Pn(e.emitsOptions, f) || (!(f in o) || d !== o[f]) && (o[f] = d, i = !0);
    }
  if (r) {
    const f = /* @__PURE__ */ I(n), d = c || B;
    for (let p = 0; p < r.length; p++) {
      const a = r[p];
      n[a] = ro(
        s,
        f,
        a,
        d[a],
        e,
        !j(d, a)
      );
    }
  }
  return i;
}
function ro(e, t, n, o, s, r) {
  const i = e[n];
  if (i != null) {
    const c = j(i, "default");
    if (c && o === void 0) {
      const f = i.default;
      if (i.type !== Function && !i.skipFactory && $(f)) {
        const { propsDefaults: d } = s;
        if (n in d)
          o = d[n];
        else {
          const p = Zt(s);
          o = d[n] = f.call(
            null,
            t
          ), p();
        }
      } else
        o = f;
      s.ce && s.ce._setProp(n, o);
    }
    i[
      0
      /* shouldCast */
    ] && (r && !c ? o = !1 : i[
      1
      /* shouldCastTrue */
    ] && (o === "" || o === tt(n)) && (o = !0));
  }
  return o;
}
const Jc = /* @__PURE__ */ new WeakMap();
function xr(e, t, n = !1) {
  const o = n ? Jc : t.propsCache, s = o.get(e);
  if (s)
    return s;
  const r = e.props, i = {}, c = [];
  let f = !1;
  if (!$(e)) {
    const p = (a) => {
      f = !0;
      const [m, w] = xr(a, t, !0);
      Y(i, m), w && c.push(...w);
    };
    !n && t.mixins.length && t.mixins.forEach(p), e.extends && p(e.extends), e.mixins && e.mixins.forEach(p);
  }
  if (!r && !f)
    return L(e) && o.set(e, Et), Et;
  if (T(r))
    for (let p = 0; p < r.length; p++) {
      process.env.NODE_ENV !== "production" && !G(r[p]) && y("props must be strings when using array syntax.", r[p]);
      const a = pe(r[p]);
      ss(a) && (i[a] = B);
    }
  else if (r) {
    process.env.NODE_ENV !== "production" && !L(r) && y("invalid props options", r);
    for (const p in r) {
      const a = pe(p);
      if (ss(a)) {
        const m = r[p], w = i[a] = T(m) || $(m) ? { type: m } : Y({}, m), A = w.type;
        let x = !1, J = !0;
        if (T(A))
          for (let q = 0; q < A.length; ++q) {
            const U = A[q], H = $(U) && U.name;
            if (H === "Boolean") {
              x = !0;
              break;
            } else H === "String" && (J = !1);
          }
        else
          x = $(A) && A.name === "Boolean";
        w[
          0
          /* shouldCast */
        ] = x, w[
          1
          /* shouldCastTrue */
        ] = J, (x || j(w, "default")) && c.push(a);
      }
    }
  }
  const d = [i, c];
  return L(e) && o.set(e, d), d;
}
function ss(e) {
  return e[0] !== "$" && !It(e) ? !0 : (process.env.NODE_ENV !== "production" && y(`Invalid prop name: "${e}" is a reserved property.`), !1);
}
function Yc(e) {
  return e === null ? "null" : typeof e == "function" ? e.name || "" : typeof e == "object" && e.constructor && e.constructor.name || "";
}
function Vr(e, t, n) {
  const o = /* @__PURE__ */ I(t), s = n.propsOptions[0], r = Object.keys(e).map((i) => pe(i));
  for (const i in s) {
    let c = s[i];
    c != null && zc(
      i,
      o[i],
      c,
      process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(o) : o,
      !r.includes(i)
    );
  }
}
function zc(e, t, n, o, s) {
  const { type: r, required: i, validator: c, skipCheck: f } = n;
  if (i && s) {
    y('Missing required prop: "' + e + '"');
    return;
  }
  if (!(t == null && !i)) {
    if (r != null && r !== !0 && !f) {
      let d = !1;
      const p = T(r) ? r : [r], a = [];
      for (let m = 0; m < p.length && !d; m++) {
        const { valid: w, expectedType: A } = Zc(t, p[m]);
        a.push(A || ""), d = w;
      }
      if (!d) {
        y(Qc(e, t, a));
        return;
      }
    }
    c && !c(t, o) && y('Invalid prop: custom validator check failed for prop "' + e + '".');
  }
}
const Xc = /* @__PURE__ */ Je(
  "String,Number,Boolean,Function,Symbol,BigInt"
);
function Zc(e, t) {
  let n;
  const o = Yc(t);
  if (o === "null")
    n = e === null;
  else if (Xc(o)) {
    const s = typeof e;
    n = s === o.toLowerCase(), !n && s === "object" && (n = e instanceof t);
  } else o === "Object" ? n = L(e) : o === "Array" ? n = T(e) : n = e instanceof t;
  return {
    valid: n,
    expectedType: o
  };
}
function Qc(e, t, n) {
  if (n.length === 0)
    return `Prop type [] for prop "${e}" won't match anything. Did you mean to use type Array instead?`;
  let o = `Invalid prop: type check failed for prop "${e}". Expected ${n.map(Sn).join(" | ")}`;
  const s = n[0], r = po(t), i = rs(t, s), c = rs(t, r);
  return n.length === 1 && is(s) && !el(s, r) && (o += ` with value ${i}`), o += `, got ${r} `, is(r) && (o += `with value ${c}.`), o;
}
function rs(e, t) {
  return t === "String" ? `"${e}"` : t === "Number" ? `${Number(e)}` : `${e}`;
}
function is(e) {
  return ["string", "number", "boolean"].some((n) => e.toLowerCase() === n);
}
function el(...e) {
  return e.some((t) => t.toLowerCase() === "boolean");
}
const Ao = (e) => e === "_" || e === "_ctx" || e === "$stable", Po = (e) => T(e) ? e.map(Ee) : [Ee(e)], tl = (e, t, n) => {
  if (t._n)
    return t;
  const o = rc((...s) => (process.env.NODE_ENV !== "production" && X && !(n === null && ge) && !(n && n.root !== X.root) && y(
    `Slot "${e}" invoked outside of the render function: this will not track dependencies used in the slot. Invoke the slot function inside the render function instead.`
  ), Po(t(...s))), n);
  return o._c = !1, o;
}, Sr = (e, t, n) => {
  const o = e._ctx;
  for (const s in e) {
    if (Ao(s)) continue;
    const r = e[s];
    if ($(r))
      t[s] = tl(s, r, o);
    else if (r != null) {
      process.env.NODE_ENV !== "production" && y(
        `Non-function value encountered for slot "${s}". Prefer function slots for better performance.`
      );
      const i = Po(r);
      t[s] = () => i;
    }
  }
}, Cr = (e, t) => {
  process.env.NODE_ENV !== "production" && !Co(e.vnode) && y(
    "Non-function value encountered for default slot. Prefer function slots for better performance."
  );
  const n = Po(t);
  e.slots.default = () => n;
}, io = (e, t, n) => {
  for (const o in t)
    (n || !Ao(o)) && (e[o] = t[o]);
}, nl = (e, t, n) => {
  const o = e.slots = Or();
  if (e.vnode.shapeFlag & 32) {
    const s = t._;
    s ? (io(o, t, n), n && mn(o, "_", s, !0)) : Sr(t, o);
  } else t && Cr(e, t);
}, ol = (e, t, n) => {
  const { vnode: o, slots: s } = e;
  let r = !0, i = B;
  if (o.shapeFlag & 32) {
    const c = t._;
    c ? process.env.NODE_ENV !== "production" && Fe ? (io(s, t, n), Me(e, "set", "$slots")) : n && c === 1 ? r = !1 : io(s, t, n) : (r = !t.$stable, Sr(t, s)), i = t;
  } else t && (Cr(e, t), i = { default: 1 });
  if (r)
    for (const c in s)
      !Ao(c) && i[c] == null && delete s[c];
};
let Tt, Be;
function mt(e, t) {
  e.appContext.config.performance && wn() && Be.mark(`vue-${t}-${e.uid}`), process.env.NODE_ENV !== "production" && nc(e, t, wn() ? Be.now() : Date.now());
}
function _t(e, t) {
  if (e.appContext.config.performance && wn()) {
    const n = `vue-${t}-${e.uid}`, o = n + ":end", s = `<${Qt(e, e.type)}> ${t}`;
    Be.mark(o), Be.measure(s, n, o), Be.clearMeasures(s), Be.clearMarks(n), Be.clearMarks(o);
  }
  process.env.NODE_ENV !== "production" && oc(e, t, wn() ? Be.now() : Date.now());
}
function wn() {
  return Tt !== void 0 || (typeof window < "u" && window.performance ? (Tt = !0, Be = window.performance) : Tt = !1), Tt;
}
function sl() {
  const e = [];
  if (process.env.NODE_ENV !== "production" && e.length) {
    const t = e.length > 1;
    console.warn(
      `Feature flag${t ? "s" : ""} ${e.join(", ")} ${t ? "are" : "is"} not explicitly defined. You are running the esm-bundler build of Vue, which expects these compile-time feature flags to be globally injected via the bundler config in order to get better tree-shaking in the production bundle.

For more details, see https://link.vuejs.org/feature-flags.`
    );
  }
}
const ue = fl;
function rl(e) {
  return il(e);
}
function il(e, t) {
  sl();
  const n = Jt();
  n.__VUE__ = !0, process.env.NODE_ENV !== "production" && xo(n.__VUE_DEVTOOLS_GLOBAL_HOOK__, n);
  const {
    insert: o,
    remove: s,
    patchProp: r,
    createElement: i,
    createText: c,
    createComment: f,
    setText: d,
    setElementText: p,
    parentNode: a,
    nextSibling: m,
    setScopeId: w = Q,
    insertStaticContent: A
  } = e, x = (l, u, h, E = null, g = null, _ = null, O = void 0, b = null, N = process.env.NODE_ENV !== "production" && Fe ? !1 : !!u.dynamicChildren) => {
    if (l === u)
      return;
    l && !$t(l, u) && (E = tn(l), Ze(l, g, _, !0), l = null), u.patchFlag === -2 && (N = !1, u.dynamicChildren = null);
    const { type: v, ref: C, shapeFlag: D } = u;
    switch (v) {
      case Xt:
        J(l, u, h, E);
        break;
      case ye:
        q(l, u, h, E);
        break;
      case pn:
        l == null ? U(u, h, E, O) : process.env.NODE_ENV !== "production" && H(l, u, h, O);
        break;
      case Pe:
        en(
          l,
          u,
          h,
          E,
          g,
          _,
          O,
          b,
          N
        );
        break;
      default:
        D & 1 ? ee(
          l,
          u,
          h,
          E,
          g,
          _,
          O,
          b,
          N
        ) : D & 6 ? Ro(
          l,
          u,
          h,
          E,
          g,
          _,
          O,
          b,
          N
        ) : D & 64 || D & 128 ? v.process(
          l,
          u,
          h,
          E,
          g,
          _,
          O,
          b,
          N,
          xt
        ) : process.env.NODE_ENV !== "production" && y("Invalid VNode type:", v, `(${typeof v})`);
    }
    C != null && g ? Ft(C, l && l.ref, _, u || l, !u) : C == null && l && l.ref != null && Ft(l.ref, null, _, l, !0);
  }, J = (l, u, h, E) => {
    if (l == null)
      o(
        u.el = c(u.children),
        h,
        E
      );
    else {
      const g = u.el = l.el;
      u.children !== l.children && d(g, u.children);
    }
  }, q = (l, u, h, E) => {
    l == null ? o(
      u.el = f(u.children || ""),
      h,
      E
    ) : u.el = l.el;
  }, U = (l, u, h, E) => {
    [l.el, l.anchor] = A(
      l.children,
      u,
      h,
      E,
      l.el,
      l.anchor
    );
  }, H = (l, u, h, E) => {
    if (u.children !== l.children) {
      const g = m(l.anchor);
      S(l), [u.el, u.anchor] = A(
        u.children,
        h,
        g,
        E
      );
    } else
      u.el = l.el, u.anchor = l.anchor;
  }, he = ({ el: l, anchor: u }, h, E) => {
    let g;
    for (; l && l !== u; )
      g = m(l), o(l, h, E), l = g;
    o(u, h, E);
  }, S = ({ el: l, anchor: u }) => {
    let h;
    for (; l && l !== u; )
      h = m(l), s(l), l = h;
    s(u);
  }, ee = (l, u, h, E, g, _, O, b, N) => {
    if (u.type === "svg" ? O = "svg" : u.type === "math" && (O = "mathml"), l == null)
      _e(
        u,
        h,
        E,
        g,
        _,
        O,
        b,
        N
      );
    else {
      const v = l.el && l.el._isVueCE ? l.el : null;
      try {
        v && v._beginPatch(), Ue(
          l,
          u,
          g,
          _,
          O,
          b,
          N
        );
      } finally {
        v && v._endPatch();
      }
    }
  }, _e = (l, u, h, E, g, _, O, b) => {
    let N, v;
    const { props: C, shapeFlag: D, transition: V, dirs: P } = l;
    if (N = l.el = i(
      l.type,
      _,
      C && C.is,
      C
    ), D & 8 ? p(N, l.children) : D & 16 && ie(
      l.children,
      N,
      null,
      E,
      g,
      qn(l, _),
      O,
      b
    ), P && ot(l, null, E, "created"), te(N, l, l.scopeId, O, E), C) {
      for (const k in C)
        k !== "value" && !It(k) && r(N, k, null, C[k], _, E);
      "value" in C && r(N, "value", null, C.value, _), (v = C.onVnodeBeforeMount) && Te(v, E, l);
    }
    process.env.NODE_ENV !== "production" && (mn(N, "__vnode", l, !0), mn(N, "__vueParentComponent", E, !0)), P && ot(l, null, E, "beforeMount");
    const F = cl(g, V);
    F && V.beforeEnter(N), o(N, u, h), ((v = C && C.onVnodeMounted) || F || P) && ue(() => {
      v && Te(v, E, l), F && V.enter(N), P && ot(l, null, E, "mounted");
    }, g);
  }, te = (l, u, h, E, g) => {
    if (h && w(l, h), E)
      for (let _ = 0; _ < E.length; _++)
        w(l, E[_]);
    if (g) {
      let _ = g.subTree;
      if (process.env.NODE_ENV !== "production" && _.patchFlag > 0 && _.patchFlag & 2048 && (_ = $o(_.children) || _), u === _ || Ar(_.type) && (_.ssContent === u || _.ssFallback === u)) {
        const O = g.vnode;
        te(
          l,
          O,
          O.scopeId,
          O.slotScopeIds,
          g.parent
        );
      }
    }
  }, ie = (l, u, h, E, g, _, O, b, N = 0) => {
    for (let v = N; v < l.length; v++) {
      const C = l[v] = b ? ke(l[v]) : Ee(l[v]);
      x(
        null,
        C,
        u,
        h,
        E,
        g,
        _,
        O,
        b
      );
    }
  }, Ue = (l, u, h, E, g, _, O) => {
    const b = u.el = l.el;
    process.env.NODE_ENV !== "production" && (b.__vnode = u);
    let { patchFlag: N, dynamicChildren: v, dirs: C } = u;
    N |= l.patchFlag & 16;
    const D = l.props || B, V = u.props || B;
    let P;
    if (h && st(h, !1), (P = V.onVnodeBeforeUpdate) && Te(P, h, u, l), C && ot(u, l, h, "beforeUpdate"), h && st(h, !0), process.env.NODE_ENV !== "production" && Fe && (N = 0, O = !1, v = null), (D.innerHTML && V.innerHTML == null || D.textContent && V.textContent == null) && p(b, ""), v ? (ze(
      l.dynamicChildren,
      v,
      b,
      h,
      E,
      qn(u, g),
      _
    ), process.env.NODE_ENV !== "production" && an(l, u)) : O || xe(
      l,
      u,
      b,
      null,
      h,
      E,
      qn(u, g),
      _,
      !1
    ), N > 0) {
      if (N & 16)
        ve(b, D, V, h, g);
      else if (N & 2 && D.class !== V.class && r(b, "class", null, V.class, g), N & 4 && r(b, "style", D.style, V.style, g), N & 8) {
        const F = u.dynamicProps;
        for (let k = 0; k < F.length; k++) {
          const W = F[k], le = D[W], fe = V[W];
          (fe !== le || W === "value") && r(b, W, le, fe, g, h);
        }
      }
      N & 1 && l.children !== u.children && p(b, u.children);
    } else !O && v == null && ve(b, D, V, h, g);
    ((P = V.onVnodeUpdated) || C) && ue(() => {
      P && Te(P, h, u, l), C && ot(u, l, h, "updated");
    }, E);
  }, ze = (l, u, h, E, g, _, O) => {
    for (let b = 0; b < u.length; b++) {
      const N = l[b], v = u[b], C = (
        // oldVNode may be an errored async setup() component inside Suspense
        // which will not have a mounted element
        N.el && // - In the case of a Fragment, we need to provide the actual parent
        // of the Fragment itself so it can move its children.
        (N.type === Pe || // - In the case of different nodes, there is going to be a replacement
        // which also requires the correct parent container
        !$t(N, v) || // - In the case of a component, it could contain anything.
        N.shapeFlag & 198) ? a(N.el) : (
          // In other cases, the parent container is not actually used so we
          // just pass the block element here to avoid a DOM parentNode call.
          h
        )
      );
      x(
        N,
        v,
        C,
        null,
        E,
        g,
        _,
        O,
        !0
      );
    }
  }, ve = (l, u, h, E, g) => {
    if (u !== h) {
      if (u !== B)
        for (const _ in u)
          !It(_) && !(_ in h) && r(
            l,
            _,
            u[_],
            null,
            g,
            E
          );
      for (const _ in h) {
        if (It(_)) continue;
        const O = h[_], b = u[_];
        O !== b && _ !== "value" && r(l, _, b, O, g, E);
      }
      "value" in h && r(l, "value", u.value, h.value, g);
    }
  }, en = (l, u, h, E, g, _, O, b, N) => {
    const v = u.el = l ? l.el : c(""), C = u.anchor = l ? l.anchor : c("");
    let { patchFlag: D, dynamicChildren: V, slotScopeIds: P } = u;
    process.env.NODE_ENV !== "production" && // #5523 dev root fragment may inherit directives
    (Fe || D & 2048) && (D = 0, N = !1, V = null), P && (b = b ? b.concat(P) : P), l == null ? (o(v, h, E), o(C, h, E), ie(
      // #10007
      // such fragment like `<></>` will be compiled into
      // a fragment which doesn't have a children.
      // In this case fallback to an empty array
      u.children || [],
      h,
      C,
      g,
      _,
      O,
      b,
      N
    )) : D > 0 && D & 64 && V && // #2715 the previous fragment could've been a BAILed one as a result
    // of renderSlot() with no valid children
    l.dynamicChildren && l.dynamicChildren.length === V.length ? (ze(
      l.dynamicChildren,
      V,
      h,
      g,
      _,
      O,
      b
    ), process.env.NODE_ENV !== "production" ? an(l, u) : (
      // #2080 if the stable fragment has a key, it's a <template v-for> that may
      //  get moved around. Make sure all root level vnodes inherit el.
      // #2134 or if it's a component root, it may also get moved around
      // as the component is being moved.
      (u.key != null || g && u === g.subTree) && an(
        l,
        u,
        !0
        /* shallow */
      )
    )) : xe(
      l,
      u,
      h,
      C,
      g,
      _,
      O,
      b,
      N
    );
  }, Ro = (l, u, h, E, g, _, O, b, N) => {
    u.slotScopeIds = b, l == null ? u.shapeFlag & 512 ? g.ctx.activate(
      u,
      h,
      E,
      O,
      N
    ) : Xe(
      u,
      h,
      E,
      g,
      _,
      O,
      N
    ) : ce(l, u, N);
  }, Xe = (l, u, h, E, g, _, O) => {
    const b = l.component = Nl(
      l,
      E,
      g
    );
    if (process.env.NODE_ENV !== "production" && b.type.__hmrId && Gi(b), process.env.NODE_ENV !== "production" && (cn(l), mt(b, "mount")), Co(l) && (b.ctx.renderer = xt), process.env.NODE_ENV !== "production" && mt(b, "init"), yl(b, !1, O), process.env.NODE_ENV !== "production" && _t(b, "init"), process.env.NODE_ENV !== "production" && Fe && (l.el = null), b.asyncDep) {
      if (g && g.registerDep(b, R, O), !l.el) {
        const N = b.subTree = pt(ye);
        q(null, N, u, h), l.placeholder = N.el;
      }
    } else
      R(
        b,
        l,
        u,
        h,
        g,
        _,
        O
      );
    process.env.NODE_ENV !== "production" && (ln(), _t(b, "mount"));
  }, ce = (l, u, h) => {
    const E = u.component = l.component;
    if (Wc(l, u, h))
      if (E.asyncDep && !E.asyncResolved) {
        process.env.NODE_ENV !== "production" && cn(u), M(E, u, h), process.env.NODE_ENV !== "production" && ln();
        return;
      } else
        E.next = u, E.update();
    else
      u.el = l.el, E.vnode = u;
  }, R = (l, u, h, E, g, _, O) => {
    const b = () => {
      if (l.isMounted) {
        let { next: D, bu: V, u: P, parent: F, vnode: k } = l;
        {
          const Se = Tr(l);
          if (Se) {
            D && (D.el = k.el, M(l, D, O)), Se.asyncDep.then(() => {
              ue(() => {
                l.isUnmounted || v();
              }, g);
            });
            return;
          }
        }
        let W = D, le;
        process.env.NODE_ENV !== "production" && cn(D || l.vnode), st(l, !1), D ? (D.el = k.el, M(l, D, O)) : D = k, V && St(V), (le = D.props && D.props.onVnodeBeforeUpdate) && Te(le, F, D, k), st(l, !0), process.env.NODE_ENV !== "production" && mt(l, "render");
        const fe = ts(l);
        process.env.NODE_ENV !== "production" && _t(l, "render");
        const Ve = l.subTree;
        l.subTree = fe, process.env.NODE_ENV !== "production" && mt(l, "patch"), x(
          Ve,
          fe,
          // parent may have changed if it's in a teleport
          a(Ve.el),
          // anchor may have changed if it's in a fragment
          tn(Ve),
          l,
          g,
          _
        ), process.env.NODE_ENV !== "production" && _t(l, "patch"), D.el = fe.el, W === null && Bc(l, fe.el), P && ue(P, g), (le = D.props && D.props.onVnodeUpdated) && ue(
          () => Te(le, F, D, k),
          g
        ), process.env.NODE_ENV !== "production" && ir(l), process.env.NODE_ENV !== "production" && ln();
      } else {
        let D;
        const { el: V, props: P } = u, { bm: F, m: k, parent: W, root: le, type: fe } = l, Ve = jt(u);
        st(l, !1), F && St(F), !Ve && (D = P && P.onVnodeBeforeMount) && Te(D, W, u), st(l, !0);
        {
          le.ce && le.ce._hasShadowRoot() && le.ce._injectChildStyle(
            fe,
            l.parent ? l.parent.type : void 0
          ), process.env.NODE_ENV !== "production" && mt(l, "render");
          const Se = l.subTree = ts(l);
          process.env.NODE_ENV !== "production" && _t(l, "render"), process.env.NODE_ENV !== "production" && mt(l, "patch"), x(
            null,
            Se,
            h,
            E,
            l,
            g,
            _
          ), process.env.NODE_ENV !== "production" && _t(l, "patch"), u.el = Se.el;
        }
        if (k && ue(k, g), !Ve && (D = P && P.onVnodeMounted)) {
          const Se = u;
          ue(
            () => Te(D, W, Se),
            g
          );
        }
        (u.shapeFlag & 256 || W && jt(W.vnode) && W.vnode.shapeFlag & 256) && l.a && ue(l.a, g), l.isMounted = !0, process.env.NODE_ENV !== "production" && Qi(l), u = h = E = null;
      }
    };
    l.scope.on();
    const N = l.effect = new Rs(b);
    l.scope.off();
    const v = l.update = N.run.bind(N), C = l.job = N.runIfDirty.bind(N);
    C.i = l, C.id = l.uid, N.scheduler = () => $n(C), st(l, !0), process.env.NODE_ENV !== "production" && (N.onTrack = l.rtc ? (D) => St(l.rtc, D) : void 0, N.onTrigger = l.rtg ? (D) => St(l.rtg, D) : void 0), v();
  }, M = (l, u, h) => {
    u.component = l;
    const E = l.vnode.props;
    l.vnode = u, l.next = null, Gc(l, u.props, E, h), ol(l, u.children, h), De(), qo(l), we();
  }, xe = (l, u, h, E, g, _, O, b, N = !1) => {
    const v = l && l.children, C = l ? l.shapeFlag : 0, D = u.children, { patchFlag: V, shapeFlag: P } = u;
    if (V > 0) {
      if (V & 128) {
        Dt(
          v,
          D,
          h,
          E,
          g,
          _,
          O,
          b,
          N
        );
        return;
      } else if (V & 256) {
        Mn(
          v,
          D,
          h,
          E,
          g,
          _,
          O,
          b,
          N
        );
        return;
      }
    }
    P & 8 ? (C & 16 && wt(v, g, _), D !== v && p(h, D)) : C & 16 ? P & 16 ? Dt(
      v,
      D,
      h,
      E,
      g,
      _,
      O,
      b,
      N
    ) : wt(v, g, _, !0) : (C & 8 && p(h, ""), P & 16 && ie(
      D,
      h,
      E,
      g,
      _,
      O,
      b,
      N
    ));
  }, Mn = (l, u, h, E, g, _, O, b, N) => {
    l = l || Et, u = u || Et;
    const v = l.length, C = u.length, D = Math.min(v, C);
    let V;
    for (V = 0; V < D; V++) {
      const P = u[V] = N ? ke(u[V]) : Ee(u[V]);
      x(
        l[V],
        P,
        h,
        null,
        g,
        _,
        O,
        b,
        N
      );
    }
    v > C ? wt(
      l,
      g,
      _,
      !0,
      !1,
      D
    ) : ie(
      u,
      h,
      E,
      g,
      _,
      O,
      b,
      N,
      D
    );
  }, Dt = (l, u, h, E, g, _, O, b, N) => {
    let v = 0;
    const C = u.length;
    let D = l.length - 1, V = C - 1;
    for (; v <= D && v <= V; ) {
      const P = l[v], F = u[v] = N ? ke(u[v]) : Ee(u[v]);
      if ($t(P, F))
        x(
          P,
          F,
          h,
          null,
          g,
          _,
          O,
          b,
          N
        );
      else
        break;
      v++;
    }
    for (; v <= D && v <= V; ) {
      const P = l[D], F = u[V] = N ? ke(u[V]) : Ee(u[V]);
      if ($t(P, F))
        x(
          P,
          F,
          h,
          null,
          g,
          _,
          O,
          b,
          N
        );
      else
        break;
      D--, V--;
    }
    if (v > D) {
      if (v <= V) {
        const P = V + 1, F = P < C ? u[P].el : E;
        for (; v <= V; )
          x(
            null,
            u[v] = N ? ke(u[v]) : Ee(u[v]),
            h,
            F,
            g,
            _,
            O,
            b,
            N
          ), v++;
      }
    } else if (v > V)
      for (; v <= D; )
        Ze(l[v], g, _, !0), v++;
    else {
      const P = v, F = v, k = /* @__PURE__ */ new Map();
      for (v = F; v <= V; v++) {
        const ne = u[v] = N ? ke(u[v]) : Ee(u[v]);
        ne.key != null && (process.env.NODE_ENV !== "production" && k.has(ne.key) && y(
          "Duplicate keys found during update:",
          JSON.stringify(ne.key),
          "Make sure keys are unique."
        ), k.set(ne.key, v));
      }
      let W, le = 0;
      const fe = V - F + 1;
      let Ve = !1, Se = 0;
      const Vt = new Array(fe);
      for (v = 0; v < fe; v++) Vt[v] = 0;
      for (v = P; v <= D; v++) {
        const ne = l[v];
        if (le >= fe) {
          Ze(ne, g, _, !0);
          continue;
        }
        let Ce;
        if (ne.key != null)
          Ce = k.get(ne.key);
        else
          for (W = F; W <= V; W++)
            if (Vt[W - F] === 0 && $t(ne, u[W])) {
              Ce = W;
              break;
            }
        Ce === void 0 ? Ze(ne, g, _, !0) : (Vt[Ce - F] = v + 1, Ce >= Se ? Se = Ce : Ve = !0, x(
          ne,
          u[Ce],
          h,
          null,
          g,
          _,
          O,
          b,
          N
        ), le++);
      }
      const jo = Ve ? ll(Vt) : Et;
      for (W = jo.length - 1, v = fe - 1; v >= 0; v--) {
        const ne = F + v, Ce = u[ne], Ho = u[ne + 1], Lo = ne + 1 < C ? (
          // #13559, #14173 fallback to el placeholder for unresolved async component
          Ho.el || $r(Ho)
        ) : E;
        Vt[v] === 0 ? x(
          null,
          Ce,
          h,
          Lo,
          g,
          _,
          O,
          b,
          N
        ) : Ve && (W < 0 || v !== jo[W] ? ht(Ce, h, Lo, 2) : W--);
      }
    }
  }, ht = (l, u, h, E, g = null) => {
    const { el: _, type: O, transition: b, children: N, shapeFlag: v } = l;
    if (v & 6) {
      ht(l.component.subTree, u, h, E);
      return;
    }
    if (v & 128) {
      l.suspense.move(u, h, E);
      return;
    }
    if (v & 64) {
      O.move(l, u, h, xt);
      return;
    }
    if (O === Pe) {
      o(_, u, h);
      for (let D = 0; D < N.length; D++)
        ht(N[D], u, h, E);
      o(l.anchor, u, h);
      return;
    }
    if (O === pn) {
      he(l, u, h);
      return;
    }
    if (E !== 2 && v & 1 && b)
      if (E === 0)
        b.beforeEnter(_), o(_, u, h), ue(() => b.enter(_), g);
      else {
        const { leave: D, delayLeave: V, afterLeave: P } = b, F = () => {
          l.ctx.isUnmounted ? s(_) : o(_, u, h);
        }, k = () => {
          _._isLeaving && _[pc](
            !0
            /* cancelled */
          ), D(_, () => {
            F(), P && P();
          });
        };
        V ? V(_, F, k) : k();
      }
    else
      o(_, u, h);
  }, Ze = (l, u, h, E = !1, g = !1) => {
    const {
      type: _,
      props: O,
      ref: b,
      children: N,
      dynamicChildren: v,
      shapeFlag: C,
      patchFlag: D,
      dirs: V,
      cacheIndex: P
    } = l;
    if (D === -2 && (g = !1), b != null && (De(), Ft(b, null, h, l, !0), we()), P != null && (u.renderCache[P] = void 0), C & 256) {
      u.ctx.deactivate(l);
      return;
    }
    const F = C & 1 && V, k = !jt(l);
    let W;
    if (k && (W = O && O.onVnodeBeforeUnmount) && Te(W, u, l), C & 6)
      Wr(l.component, h, E);
    else {
      if (C & 128) {
        l.suspense.unmount(h, E);
        return;
      }
      F && ot(l, null, u, "beforeUnmount"), C & 64 ? l.type.remove(
        l,
        u,
        h,
        xt,
        E
      ) : v && // #5154
      // when v-once is used inside a block, setBlockTracking(-1) marks the
      // parent block with hasOnce: true
      // so that it doesn't take the fast path during unmount - otherwise
      // components nested in v-once are never unmounted.
      !v.hasOnce && // #1153: fast path should not be taken for non-stable (v-for) fragments
      (_ !== Pe || D > 0 && D & 64) ? wt(
        v,
        u,
        h,
        !1,
        !0
      ) : (_ === Pe && D & 384 || !g && C & 16) && wt(N, u, h), E && Rn(l);
    }
    (k && (W = O && O.onVnodeUnmounted) || F) && ue(() => {
      W && Te(W, u, l), F && ot(l, null, u, "unmounted");
    }, h);
  }, Rn = (l) => {
    const { type: u, el: h, anchor: E, transition: g } = l;
    if (u === Pe) {
      process.env.NODE_ENV !== "production" && l.patchFlag > 0 && l.patchFlag & 2048 && g && !g.persisted ? l.children.forEach((O) => {
        O.type === ye ? s(O.el) : Rn(O);
      }) : Kr(h, E);
      return;
    }
    if (u === pn) {
      S(l);
      return;
    }
    const _ = () => {
      s(h), g && !g.persisted && g.afterLeave && g.afterLeave();
    };
    if (l.shapeFlag & 1 && g && !g.persisted) {
      const { leave: O, delayLeave: b } = g, N = () => O(h, _);
      b ? b(l.el, _, N) : N();
    } else
      _();
  }, Kr = (l, u) => {
    let h;
    for (; l !== u; )
      h = m(l), s(l), l = h;
    s(u);
  }, Wr = (l, u, h) => {
    process.env.NODE_ENV !== "production" && l.type.__hmrId && Ji(l);
    const { bum: E, scope: g, job: _, subTree: O, um: b, m: N, a: v } = l;
    cs(N), cs(v), E && St(E), g.stop(), _ && (_.flags |= 8, Ze(O, l, u, h)), b && ue(b, u), ue(() => {
      l.isUnmounted = !0;
    }, u), process.env.NODE_ENV !== "production" && tc(l);
  }, wt = (l, u, h, E = !1, g = !1, _ = 0) => {
    for (let O = _; O < l.length; O++)
      Ze(l[O], u, h, E, g);
  }, tn = (l) => {
    if (l.shapeFlag & 6)
      return tn(l.component.subTree);
    if (l.shapeFlag & 128)
      return l.suspense.next();
    const u = m(l.anchor || l.el), h = u && u[uc];
    return h ? m(h) : u;
  };
  let Fn = !1;
  const Fo = (l, u, h) => {
    let E;
    l == null ? u._vnode && (Ze(u._vnode, null, null, !0), E = u._vnode.component) : x(
      u._vnode || null,
      l,
      u,
      null,
      null,
      null,
      h
    ), u._vnode = l, Fn || (Fn = !0, qo(E), or(), Fn = !1);
  }, xt = {
    p: x,
    um: Ze,
    m: ht,
    r: Rn,
    mt: Xe,
    mc: ie,
    pc: xe,
    pbc: ze,
    n: tn,
    o: e
  };
  return {
    render: Fo,
    hydrate: void 0,
    createApp: Fc(Fo)
  };
}
function qn({ type: e, props: t }, n) {
  return n === "svg" && e === "foreignObject" || n === "mathml" && e === "annotation-xml" && t && t.encoding && t.encoding.includes("html") ? void 0 : n;
}
function st({ effect: e, job: t }, n) {
  n ? (e.flags |= 32, t.flags |= 4) : (e.flags &= -33, t.flags &= -5);
}
function cl(e, t) {
  return (!e || e && !e.pendingBranch) && t && !t.persisted;
}
function an(e, t, n = !1) {
  const o = e.children, s = t.children;
  if (T(o) && T(s))
    for (let r = 0; r < o.length; r++) {
      const i = o[r];
      let c = s[r];
      c.shapeFlag & 1 && !c.dynamicChildren && ((c.patchFlag <= 0 || c.patchFlag === 32) && (c = s[r] = ke(s[r]), c.el = i.el), !n && c.patchFlag !== -2 && an(i, c)), c.type === Xt && (c.patchFlag === -1 && (c = s[r] = ke(c)), c.el = i.el), c.type === ye && !c.el && (c.el = i.el), process.env.NODE_ENV !== "production" && c.el && (c.el.__vnode = c);
    }
}
function ll(e) {
  const t = e.slice(), n = [0];
  let o, s, r, i, c;
  const f = e.length;
  for (o = 0; o < f; o++) {
    const d = e[o];
    if (d !== 0) {
      if (s = n[n.length - 1], e[s] < d) {
        t[o] = s, n.push(o);
        continue;
      }
      for (r = 0, i = n.length - 1; r < i; )
        c = r + i >> 1, e[n[c]] < d ? r = c + 1 : i = c;
      d < e[n[r]] && (r > 0 && (t[o] = n[r - 1]), n[r] = o);
    }
  }
  for (r = n.length, i = n[r - 1]; r-- > 0; )
    n[r] = i, i = t[i];
  return n;
}
function Tr(e) {
  const t = e.subTree.component;
  if (t)
    return t.asyncDep && !t.asyncResolved ? t : Tr(t);
}
function cs(e) {
  if (e)
    for (let t = 0; t < e.length; t++)
      e[t].flags |= 8;
}
function $r(e) {
  if (e.placeholder)
    return e.placeholder;
  const t = e.component;
  return t ? $r(t.subTree) : null;
}
const Ar = (e) => e.__isSuspense;
function fl(e, t) {
  t && t.pendingBranch ? T(e) ? t.effects.push(...e) : t.effects.push(e) : nr(e);
}
const Pe = /* @__PURE__ */ Symbol.for("v-fgt"), Xt = /* @__PURE__ */ Symbol.for("v-txt"), ye = /* @__PURE__ */ Symbol.for("v-cmt"), pn = /* @__PURE__ */ Symbol.for("v-stc"), Ht = [];
let me = null;
function ul(e = !1) {
  Ht.push(me = e ? null : []);
}
function al() {
  Ht.pop(), me = Ht[Ht.length - 1] || null;
}
let Bt = 1;
function ls(e, t = !1) {
  Bt += e, e < 0 && me && t && (me.hasOnce = !0);
}
function pl(e) {
  return e.dynamicChildren = Bt > 0 ? me || Et : null, al(), Bt > 0 && me && me.push(e), e;
}
function dl(e, t, n, o, s, r) {
  return pl(
    se(
      e,
      t,
      n,
      o,
      s,
      r,
      !0
    )
  );
}
function In(e) {
  return e ? e.__v_isVNode === !0 : !1;
}
function $t(e, t) {
  if (process.env.NODE_ENV !== "production" && t.shapeFlag & 6 && e.component) {
    const n = fn.get(t.type);
    if (n && n.has(e.component))
      return e.shapeFlag &= -257, t.shapeFlag &= -513, !1;
  }
  return e.type === t.type && e.key === t.key;
}
const hl = (...e) => Ir(
  ...e
), Pr = ({ key: e }) => e ?? null, dn = ({
  ref: e,
  ref_key: t,
  ref_for: n
}) => (typeof e == "number" && (e = "" + e), e != null ? G(e) || /* @__PURE__ */ z(e) || $(e) ? { i: ge, r: e, k: t, f: !!n } : e : null);
function se(e, t = null, n = null, o = 0, s = null, r = e === Pe ? 0 : 1, i = !1, c = !1) {
  const f = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e,
    props: t,
    key: t && Pr(t),
    ref: t && dn(t),
    scopeId: lr,
    slotScopeIds: null,
    children: n,
    component: null,
    suspense: null,
    ssContent: null,
    ssFallback: null,
    dirs: null,
    transition: null,
    el: null,
    anchor: null,
    target: null,
    targetStart: null,
    targetAnchor: null,
    staticCount: 0,
    shapeFlag: r,
    patchFlag: o,
    dynamicProps: s,
    dynamicChildren: null,
    appContext: null,
    ctx: ge
  };
  return c ? (Io(f, n), r & 128 && e.normalize(f)) : n && (f.shapeFlag |= G(n) ? 8 : 16), process.env.NODE_ENV !== "production" && f.key !== f.key && y("VNode created with invalid key (NaN). VNode type:", f.type), Bt > 0 && // avoid a block node from tracking itself
  !i && // has current parent block
  me && // presence of a patch flag indicates this node needs patching on updates.
  // component nodes also should always be patched, because even if the
  // component doesn't need to update, it needs to persist the instance on to
  // the next vnode so that it can be properly unmounted later.
  (f.patchFlag > 0 || r & 6) && // the EVENTS flag is only for hydration and if it is the only flag, the
  // vnode should not be considered dynamic due to handler caching.
  f.patchFlag !== 32 && me.push(f), f;
}
const pt = process.env.NODE_ENV !== "production" ? hl : Ir;
function Ir(e, t = null, n = null, o = 0, s = null, r = !1) {
  if ((!e || e === xc) && (process.env.NODE_ENV !== "production" && !e && y(`Invalid vnode type when creating vnode: ${e}.`), e = ye), In(e)) {
    const c = nt(
      e,
      t,
      !0
      /* mergeRef: true */
    );
    return n && Io(c, n), Bt > 0 && !r && me && (c.shapeFlag & 6 ? me[me.indexOf(e)] = c : me.push(c)), c.patchFlag = -2, c;
  }
  if (Lr(e) && (e = e.__vccOpts), t) {
    t = gl(t);
    let { class: c, style: f } = t;
    c && !G(c) && (t.class = mo(c)), L(f) && (/* @__PURE__ */ _n(f) && !T(f) && (f = Y({}, f)), t.style = go(f));
  }
  const i = G(e) ? 1 : Ar(e) ? 128 : ac(e) ? 64 : L(e) ? 4 : $(e) ? 2 : 0;
  return process.env.NODE_ENV !== "production" && i & 4 && /* @__PURE__ */ _n(e) && (e = /* @__PURE__ */ I(e), y(
    "Vue received a Component that was made a reactive object. This can lead to unnecessary performance overhead and should be avoided by marking the component with `markRaw` or using `shallowRef` instead of `ref`.",
    `
Component that was made reactive: `,
    e
  )), se(
    e,
    t,
    n,
    o,
    s,
    i,
    r,
    !0
  );
}
function gl(e) {
  return e ? /* @__PURE__ */ _n(e) || Dr(e) ? Y({}, e) : e : null;
}
function nt(e, t, n = !1, o = !1) {
  const { props: s, ref: r, patchFlag: i, children: c, transition: f } = e, d = t ? _l(s || {}, t) : s, p = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e.type,
    props: d,
    key: d && Pr(d),
    ref: t && t.ref ? (
      // #2078 in the case of <component :is="vnode" ref="extra"/>
      // if the vnode itself already has a ref, cloneVNode will need to merge
      // the refs so the single vnode can be set on multiple refs
      n && r ? T(r) ? r.concat(dn(t)) : [r, dn(t)] : dn(t)
    ) : r,
    scopeId: e.scopeId,
    slotScopeIds: e.slotScopeIds,
    children: process.env.NODE_ENV !== "production" && i === -1 && T(c) ? c.map(Mr) : c,
    target: e.target,
    targetStart: e.targetStart,
    targetAnchor: e.targetAnchor,
    staticCount: e.staticCount,
    shapeFlag: e.shapeFlag,
    // if the vnode is cloned with extra props, we can no longer assume its
    // existing patch flag to be reliable and need to add the FULL_PROPS flag.
    // note: preserve flag for fragments since they use the flag for children
    // fast paths only.
    patchFlag: t && e.type !== Pe ? i === -1 ? 16 : i | 16 : i,
    dynamicProps: e.dynamicProps,
    dynamicChildren: e.dynamicChildren,
    appContext: e.appContext,
    dirs: e.dirs,
    transition: f,
    // These should technically only be non-null on mounted VNodes. However,
    // they *should* be copied for kept-alive vnodes. So we just always copy
    // them since them being non-null during a mount doesn't affect the logic as
    // they will simply be overwritten.
    component: e.component,
    suspense: e.suspense,
    ssContent: e.ssContent && nt(e.ssContent),
    ssFallback: e.ssFallback && nt(e.ssFallback),
    placeholder: e.placeholder,
    el: e.el,
    anchor: e.anchor,
    ctx: e.ctx,
    ce: e.ce
  };
  return f && o && So(
    p,
    f.clone(p)
  ), p;
}
function Mr(e) {
  const t = nt(e);
  return T(e.children) && (t.children = e.children.map(Mr)), t;
}
function ml(e = " ", t = 0) {
  return pt(Xt, null, e, t);
}
function Ee(e) {
  return e == null || typeof e == "boolean" ? pt(ye) : T(e) ? pt(
    Pe,
    null,
    // #3666, avoid reference pollution when reusing vnode
    e.slice()
  ) : In(e) ? ke(e) : pt(Xt, null, String(e));
}
function ke(e) {
  return e.el === null && e.patchFlag !== -1 || e.memo ? e : nt(e);
}
function Io(e, t) {
  let n = 0;
  const { shapeFlag: o } = e;
  if (t == null)
    t = null;
  else if (T(t))
    n = 16;
  else if (typeof t == "object")
    if (o & 65) {
      const s = t.default;
      s && (s._c && (s._d = !1), Io(e, s()), s._c && (s._d = !0));
      return;
    } else {
      n = 32;
      const s = t._;
      !s && !Dr(t) ? t._ctx = ge : s === 3 && ge && (ge.slots._ === 1 ? t._ = 1 : (t._ = 2, e.patchFlag |= 1024));
    }
  else $(t) ? (t = { default: t, _ctx: ge }, n = 32) : (t = String(t), o & 64 ? (n = 16, t = [ml(t)]) : n = 8);
  e.children = t, e.shapeFlag |= n;
}
function _l(...e) {
  const t = {};
  for (let n = 0; n < e.length; n++) {
    const o = e[n];
    for (const s in o)
      if (s === "class")
        t.class !== o.class && (t.class = mo([t.class, o.class]));
      else if (s === "style")
        t.style = go([t.style, o.style]);
      else if (qt(s)) {
        const r = t[s], i = o[s];
        i && r !== i && !(T(r) && r.includes(i)) && (t[s] = r ? [].concat(r, i) : i);
      } else s !== "" && (t[s] = o[s]);
  }
  return t;
}
function Te(e, t, n, o = null) {
  Le(e, t, 7, [
    n,
    o
  ]);
}
const vl = vr();
let El = 0;
function Nl(e, t, n) {
  const o = e.type, s = (t ? t.appContext : e.appContext) || vl, r = {
    uid: El++,
    vnode: e,
    type: o,
    parent: t,
    appContext: s,
    root: null,
    // to be immediately set
    next: null,
    subTree: null,
    // will be set synchronously right after creation
    effect: null,
    update: null,
    // will be set synchronously right after creation
    job: null,
    scope: new li(
      !0
      /* detached */
    ),
    render: null,
    proxy: null,
    exposed: null,
    exposeProxy: null,
    withProxy: null,
    provides: t ? t.provides : Object.create(s.provides),
    ids: t ? t.ids : ["", 0, 0],
    accessCache: null,
    renderCache: [],
    // local resolved assets
    components: null,
    directives: null,
    // resolved props and emits options
    propsOptions: xr(o, s),
    emitsOptions: Er(o, s),
    // emit
    emit: null,
    // to be set immediately
    emitted: null,
    // props default value
    propsDefaults: B,
    // inheritAttrs
    inheritAttrs: o.inheritAttrs,
    // state
    ctx: B,
    data: B,
    props: B,
    attrs: B,
    slots: B,
    refs: B,
    setupState: B,
    setupContext: null,
    // suspense related
    suspense: n,
    suspenseId: n ? n.pendingId : 0,
    asyncDep: null,
    asyncResolved: !1,
    // lifecycle hooks
    // not using enums here because it results in computed properties
    isMounted: !1,
    isUnmounted: !1,
    isDeactivated: !1,
    bc: null,
    c: null,
    bm: null,
    m: null,
    bu: null,
    u: null,
    um: null,
    bum: null,
    da: null,
    a: null,
    rtg: null,
    rtc: null,
    ec: null,
    sp: null
  };
  return process.env.NODE_ENV !== "production" ? r.ctx = Vc(r) : r.ctx = { _: r }, r.root = t ? t.root : r, r.emit = Hc.bind(null, r), e.ce && e.ce(r), r;
}
let X = null;
const Rr = () => X || ge;
let xn, co;
{
  const e = Jt(), t = (n, o) => {
    let s;
    return (s = e[n]) || (s = e[n] = []), s.push(o), (r) => {
      s.length > 1 ? s.forEach((i) => i(r)) : s[0](r);
    };
  };
  xn = t(
    "__VUE_INSTANCE_SETTERS__",
    (n) => X = n
  ), co = t(
    "__VUE_SSR_SETTERS__",
    (n) => kt = n
  );
}
const Zt = (e) => {
  const t = X;
  return xn(e), e.scope.on(), () => {
    e.scope.off(), xn(t);
  };
}, fs = () => {
  X && X.scope.off(), xn(null);
}, bl = /* @__PURE__ */ Je("slot,component");
function lo(e, { isNativeTag: t }) {
  (bl(e) || t(e)) && y(
    "Do not use built-in or reserved HTML elements as component id: " + e
  );
}
function Fr(e) {
  return e.vnode.shapeFlag & 4;
}
let kt = !1;
function yl(e, t = !1, n = !1) {
  t && co(t);
  const { props: o, children: s } = e.vnode, r = Fr(e);
  kc(e, o, r, t), nl(e, s, n || t);
  const i = r ? Ol(e, t) : void 0;
  return t && co(!1), i;
}
function Ol(e, t) {
  const n = e.type;
  if (process.env.NODE_ENV !== "production") {
    if (n.name && lo(n.name, e.appContext.config), n.components) {
      const s = Object.keys(n.components);
      for (let r = 0; r < s.length; r++)
        lo(s[r], e.appContext.config);
    }
    if (n.directives) {
      const s = Object.keys(n.directives);
      for (let r = 0; r < s.length; r++)
        fr(s[r]);
    }
    n.compilerOptions && Dl() && y(
      '"compilerOptions" is only supported when using a build of Vue that includes the runtime compiler. Since you are using a runtime-only build, the options should be passed via your build tool config instead.'
    );
  }
  e.accessCache = /* @__PURE__ */ Object.create(null), e.proxy = new Proxy(e.ctx, gr), process.env.NODE_ENV !== "production" && Sc(e);
  const { setup: o } = n;
  if (o) {
    De();
    const s = e.setupContext = o.length > 1 ? xl(e) : null, r = Zt(e), i = Ot(
      o,
      e,
      0,
      [
        process.env.NODE_ENV !== "production" ? /* @__PURE__ */ Re(e.props) : e.props,
        s
      ]
    ), c = ao(i);
    if (we(), r(), (c || e.sp) && !jt(e) && pr(e), c) {
      if (i.then(fs, fs), t)
        return i.then((f) => {
          us(e, f, t);
        }).catch((f) => {
          Yt(f, e, 0);
        });
      if (e.asyncDep = i, process.env.NODE_ENV !== "production" && !e.suspense) {
        const f = Qt(e, n);
        y(
          `Component <${f}>: setup function returned a promise, but no <Suspense> boundary was found in the parent component tree. A component with async setup() must be nested in a <Suspense> in order to be rendered.`
        );
      }
    } else
      us(e, i, t);
  } else
    jr(e, t);
}
function us(e, t, n) {
  $(t) ? e.type.__ssrInlineRender ? e.ssrRender = t : e.render = t : L(t) ? (process.env.NODE_ENV !== "production" && In(t) && y(
    "setup() should not return VNodes directly - return a render function instead."
  ), process.env.NODE_ENV !== "production" && (e.devtoolsRawSetupState = t), e.setupState = Zs(t), process.env.NODE_ENV !== "production" && Cc(e)) : process.env.NODE_ENV !== "production" && t !== void 0 && y(
    `setup() should return an object. Received: ${t === null ? "null" : typeof t}`
  ), jr(e, n);
}
const Dl = () => !0;
function jr(e, t, n) {
  const o = e.type;
  e.render || (e.render = o.render || Q);
  {
    const s = Zt(e);
    De();
    try {
      $c(e);
    } finally {
      we(), s();
    }
  }
  process.env.NODE_ENV !== "production" && !o.render && e.render === Q && !t && (o.template ? y(
    'Component provided template option but runtime compilation is not supported in this build of Vue. Configure your bundler to alias "vue" to "vue/dist/vue.esm-bundler.js".'
  ) : y("Component is missing template or render function: ", o));
}
const as = process.env.NODE_ENV !== "production" ? {
  get(e, t) {
    return Dn(), Z(e, "get", ""), e[t];
  },
  set() {
    return y("setupContext.attrs is readonly."), !1;
  },
  deleteProperty() {
    return y("setupContext.attrs is readonly."), !1;
  }
} : {
  get(e, t) {
    return Z(e, "get", ""), e[t];
  }
};
function wl(e) {
  return new Proxy(e.slots, {
    get(t, n) {
      return Z(e, "get", "$slots"), t[n];
    }
  });
}
function xl(e) {
  const t = (n) => {
    if (process.env.NODE_ENV !== "production" && (e.exposed && y("expose() should be called only once per setup()."), n != null)) {
      let o = typeof n;
      o === "object" && (T(n) ? o = "array" : /* @__PURE__ */ z(n) && (o = "ref")), o !== "object" && y(
        `expose() should be passed a plain object, received ${o}.`
      );
    }
    e.exposed = n || {};
  };
  if (process.env.NODE_ENV !== "production") {
    let n, o;
    return Object.freeze({
      get attrs() {
        return n || (n = new Proxy(e.attrs, as));
      },
      get slots() {
        return o || (o = wl(e));
      },
      get emit() {
        return (s, ...r) => e.emit(s, ...r);
      },
      expose: t
    });
  } else
    return {
      attrs: new Proxy(e.attrs, as),
      slots: e.slots,
      emit: e.emit,
      expose: t
    };
}
function Mo(e) {
  return e.exposed ? e.exposeProxy || (e.exposeProxy = new Proxy(Zs(Ci(e.exposed)), {
    get(t, n) {
      if (n in t)
        return t[n];
      if (n in at)
        return at[n](e);
    },
    has(t, n) {
      return n in t || n in at;
    }
  })) : e.proxy;
}
const Vl = /(?:^|[-_])\w/g, Sl = (e) => e.replace(Vl, (t) => t.toUpperCase()).replace(/[-_]/g, "");
function Hr(e, t = !0) {
  return $(e) ? e.displayName || e.name : e.name || t && e.__name;
}
function Qt(e, t, n = !1) {
  let o = Hr(t);
  if (!o && t.__file) {
    const s = t.__file.match(/([^/\\]+)\.\w+$/);
    s && (o = s[1]);
  }
  if (!o && e) {
    const s = (r) => {
      for (const i in r)
        if (r[i] === t)
          return i;
    };
    o = s(e.components) || e.parent && s(
      e.parent.type.components
    ) || s(e.appContext.components);
  }
  return o ? Sl(o) : n ? "App" : "Anonymous";
}
function Lr(e) {
  return $(e) && "__vccOpts" in e;
}
const Cl = (e, t) => {
  const n = /* @__PURE__ */ Ri(e, t, kt);
  if (process.env.NODE_ENV !== "production") {
    const o = Rr();
    o && o.appContext.config.warnRecursiveComputed && (n._warnRecursive = !0);
  }
  return n;
};
function Tl() {
  if (process.env.NODE_ENV === "production" || typeof window > "u")
    return;
  const e = { style: "color:#3ba776" }, t = { style: "color:#1677ff" }, n = { style: "color:#f5222d" }, o = { style: "color:#eb2f96" }, s = {
    __vue_custom_formatter: !0,
    header(a) {
      if (!L(a))
        return null;
      if (a.__isVue)
        return ["div", e, "VueInstance"];
      if (/* @__PURE__ */ z(a)) {
        De();
        const m = a.value;
        return we(), [
          "div",
          {},
          ["span", e, p(a)],
          "<",
          c(m),
          ">"
        ];
      } else {
        if (/* @__PURE__ */ ft(a))
          return [
            "div",
            {},
            ["span", e, /* @__PURE__ */ de(a) ? "ShallowReactive" : "Reactive"],
            "<",
            c(a),
            `>${/* @__PURE__ */ He(a) ? " (readonly)" : ""}`
          ];
        if (/* @__PURE__ */ He(a))
          return [
            "div",
            {},
            ["span", e, /* @__PURE__ */ de(a) ? "ShallowReadonly" : "Readonly"],
            "<",
            c(a),
            ">"
          ];
      }
      return null;
    },
    hasBody(a) {
      return a && a.__isVue;
    },
    body(a) {
      if (a && a.__isVue)
        return [
          "div",
          {},
          ...r(a.$)
        ];
    }
  };
  function r(a) {
    const m = [];
    a.type.props && a.props && m.push(i("props", /* @__PURE__ */ I(a.props))), a.setupState !== B && m.push(i("setup", a.setupState)), a.data !== B && m.push(i("data", /* @__PURE__ */ I(a.data)));
    const w = f(a, "computed");
    w && m.push(i("computed", w));
    const A = f(a, "inject");
    return A && m.push(i("injected", A)), m.push([
      "div",
      {},
      [
        "span",
        {
          style: o.style + ";opacity:0.66"
        },
        "$ (internal): "
      ],
      ["object", { object: a }]
    ]), m;
  }
  function i(a, m) {
    return m = Y({}, m), Object.keys(m).length ? [
      "div",
      { style: "line-height:1.25em;margin-bottom:0.6em" },
      [
        "div",
        {
          style: "color:#476582"
        },
        a
      ],
      [
        "div",
        {
          style: "padding-left:1.25em"
        },
        ...Object.keys(m).map((w) => [
          "div",
          {},
          ["span", o, w + ": "],
          c(m[w], !1)
        ])
      ]
    ] : ["span", {}];
  }
  function c(a, m = !0) {
    return typeof a == "number" ? ["span", t, a] : typeof a == "string" ? ["span", n, JSON.stringify(a)] : typeof a == "boolean" ? ["span", o, a] : L(a) ? ["object", { object: m ? /* @__PURE__ */ I(a) : a }] : ["span", n, String(a)];
  }
  function f(a, m) {
    const w = a.type;
    if ($(w))
      return;
    const A = {};
    for (const x in a.ctx)
      d(w, x, m) && (A[x] = a.ctx[x]);
    return A;
  }
  function d(a, m, w) {
    const A = a[w];
    if (T(A) && A.includes(m) || L(A) && m in A || a.extends && d(a.extends, m, w) || a.mixins && a.mixins.some((x) => d(x, m, w)))
      return !0;
  }
  function p(a) {
    return /* @__PURE__ */ de(a) ? "ShallowRef" : a.effect ? "ComputedRef" : "Ref";
  }
  window.devtoolsFormatters ? window.devtoolsFormatters.push(s) : window.devtoolsFormatters = [s];
}
const ps = "3.5.30", qe = process.env.NODE_ENV !== "production" ? y : Q;
process.env.NODE_ENV;
process.env.NODE_ENV;
/**
* @vue/runtime-dom v3.5.30
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let fo;
const ds = typeof window < "u" && window.trustedTypes;
if (ds)
  try {
    fo = /* @__PURE__ */ ds.createPolicy("vue", {
      createHTML: (e) => e
    });
  } catch (e) {
    process.env.NODE_ENV !== "production" && qe(`Error creating trusted types policy: ${e}`);
  }
const Ur = fo ? (e) => fo.createHTML(e) : (e) => e, $l = "http://www.w3.org/2000/svg", Al = "http://www.w3.org/1998/Math/MathML", We = typeof document < "u" ? document : null, hs = We && /* @__PURE__ */ We.createElement("template"), Pl = {
  insert: (e, t, n) => {
    t.insertBefore(e, n || null);
  },
  remove: (e) => {
    const t = e.parentNode;
    t && t.removeChild(e);
  },
  createElement: (e, t, n, o) => {
    const s = t === "svg" ? We.createElementNS($l, e) : t === "mathml" ? We.createElementNS(Al, e) : n ? We.createElement(e, { is: n }) : We.createElement(e);
    return e === "select" && o && o.multiple != null && s.setAttribute("multiple", o.multiple), s;
  },
  createText: (e) => We.createTextNode(e),
  createComment: (e) => We.createComment(e),
  setText: (e, t) => {
    e.nodeValue = t;
  },
  setElementText: (e, t) => {
    e.textContent = t;
  },
  parentNode: (e) => e.parentNode,
  nextSibling: (e) => e.nextSibling,
  querySelector: (e) => We.querySelector(e),
  setScopeId(e, t) {
    e.setAttribute(t, "");
  },
  // __UNSAFE__
  // Reason: innerHTML.
  // Static content here can only come from compiled templates.
  // As long as the user only uses trusted templates, this is safe.
  insertStaticContent(e, t, n, o, s, r) {
    const i = n ? n.previousSibling : t.lastChild;
    if (s && (s === r || s.nextSibling))
      for (; t.insertBefore(s.cloneNode(!0), n), !(s === r || !(s = s.nextSibling)); )
        ;
    else {
      hs.innerHTML = Ur(
        o === "svg" ? `<svg>${e}</svg>` : o === "mathml" ? `<math>${e}</math>` : e
      );
      const c = hs.content;
      if (o === "svg" || o === "mathml") {
        const f = c.firstChild;
        for (; f.firstChild; )
          c.appendChild(f.firstChild);
        c.removeChild(f);
      }
      t.insertBefore(c, n);
    }
    return [
      // first
      i ? i.nextSibling : t.firstChild,
      // last
      n ? n.previousSibling : t.lastChild
    ];
  }
}, Il = /* @__PURE__ */ Symbol("_vtc");
function Ml(e, t, n) {
  const o = e[Il];
  o && (t = (t ? [t, ...o] : [...o]).join(" ")), t == null ? e.removeAttribute("class") : n ? e.setAttribute("class", t) : e.className = t;
}
const gs = /* @__PURE__ */ Symbol("_vod"), Rl = /* @__PURE__ */ Symbol("_vsh"), Fl = /* @__PURE__ */ Symbol(process.env.NODE_ENV !== "production" ? "CSS_VAR_TEXT" : ""), jl = /(?:^|;)\s*display\s*:/;
function Hl(e, t, n) {
  const o = e.style, s = G(n);
  let r = !1;
  if (n && !s) {
    if (t)
      if (G(t))
        for (const i of t.split(";")) {
          const c = i.slice(0, i.indexOf(":")).trim();
          n[c] == null && hn(o, c, "");
        }
      else
        for (const i in t)
          n[i] == null && hn(o, i, "");
    for (const i in n)
      i === "display" && (r = !0), hn(o, i, n[i]);
  } else if (s) {
    if (t !== n) {
      const i = o[Fl];
      i && (n += ";" + i), o.cssText = n, r = jl.test(n);
    }
  } else t && e.removeAttribute("style");
  gs in e && (e[gs] = r ? o.display : "", e[Rl] && (o.display = "none"));
}
const Ll = /[^\\];\s*$/, ms = /\s*!important$/;
function hn(e, t, n) {
  if (T(n))
    n.forEach((o) => hn(e, t, o));
  else if (n == null && (n = ""), process.env.NODE_ENV !== "production" && Ll.test(n) && qe(
    `Unexpected semicolon at the end of '${t}' style value: '${n}'`
  ), t.startsWith("--"))
    e.setProperty(t, n);
  else {
    const o = Ul(e, t);
    ms.test(n) ? e.setProperty(
      tt(o),
      n.replace(ms, ""),
      "important"
    ) : e[o] = n;
  }
}
const _s = ["Webkit", "Moz", "ms"], Gn = {};
function Ul(e, t) {
  const n = Gn[t];
  if (n)
    return n;
  let o = pe(t);
  if (o !== "filter" && o in e)
    return Gn[t] = o;
  o = Sn(o);
  for (let s = 0; s < _s.length; s++) {
    const r = _s[s] + o;
    if (r in e)
      return Gn[t] = r;
  }
  return t;
}
const vs = "http://www.w3.org/1999/xlink";
function Es(e, t, n, o, s, r = ii(t)) {
  o && t.startsWith("xlink:") ? n == null ? e.removeAttributeNS(vs, t.slice(6, t.length)) : e.setAttributeNS(vs, t, n) : n == null || r && !As(n) ? e.removeAttribute(t) : e.setAttribute(
    t,
    r ? "" : je(n) ? String(n) : n
  );
}
function Ns(e, t, n, o, s) {
  if (t === "innerHTML" || t === "textContent") {
    n != null && (e[t] = t === "innerHTML" ? Ur(n) : n);
    return;
  }
  const r = e.tagName;
  if (t === "value" && r !== "PROGRESS" && // custom elements may use _value internally
  !r.includes("-")) {
    const c = r === "OPTION" ? e.getAttribute("value") || "" : e.value, f = n == null ? (
      // #11647: value should be set as empty string for null and undefined,
      // but <input type="checkbox"> should be set as 'on'.
      e.type === "checkbox" ? "on" : ""
    ) : String(n);
    (c !== f || !("_value" in e)) && (e.value = f), n == null && e.removeAttribute(t), e._value = n;
    return;
  }
  let i = !1;
  if (n === "" || n == null) {
    const c = typeof e[t];
    c === "boolean" ? n = As(n) : n == null && c === "string" ? (n = "", i = !0) : c === "number" && (n = 0, i = !0);
  }
  try {
    e[t] = n;
  } catch (c) {
    process.env.NODE_ENV !== "production" && !i && qe(
      `Failed setting prop "${t}" on <${r.toLowerCase()}>: value ${n} is invalid.`,
      c
    );
  }
  i && e.removeAttribute(s || t);
}
function Kl(e, t, n, o) {
  e.addEventListener(t, n, o);
}
function Wl(e, t, n, o) {
  e.removeEventListener(t, n, o);
}
const bs = /* @__PURE__ */ Symbol("_vei");
function Bl(e, t, n, o, s = null) {
  const r = e[bs] || (e[bs] = {}), i = r[t];
  if (o && i)
    i.value = process.env.NODE_ENV !== "production" ? Os(o, t) : o;
  else {
    const [c, f] = kl(t);
    if (o) {
      const d = r[t] = Jl(
        process.env.NODE_ENV !== "production" ? Os(o, t) : o,
        s
      );
      Kl(e, c, d, f);
    } else i && (Wl(e, c, i, f), r[t] = void 0);
  }
}
const ys = /(?:Once|Passive|Capture)$/;
function kl(e) {
  let t;
  if (ys.test(e)) {
    t = {};
    let o;
    for (; o = e.match(ys); )
      e = e.slice(0, e.length - o[0].length), t[o[0].toLowerCase()] = !0;
  }
  return [e[2] === ":" ? e.slice(3) : tt(e.slice(2)), t];
}
let Jn = 0;
const ql = /* @__PURE__ */ Promise.resolve(), Gl = () => Jn || (ql.then(() => Jn = 0), Jn = Date.now());
function Jl(e, t) {
  const n = (o) => {
    if (!o._vts)
      o._vts = Date.now();
    else if (o._vts <= n.attached)
      return;
    Le(
      Yl(o, n.value),
      t,
      5,
      [o]
    );
  };
  return n.value = e, n.attached = Gl(), n;
}
function Os(e, t) {
  return $(e) || T(e) ? e : (qe(
    `Wrong type passed as event handler to ${t} - did you forget @ or : in front of your prop?
Expected function or array of functions, received type ${typeof e}.`
  ), Q);
}
function Yl(e, t) {
  if (T(t)) {
    const n = e.stopImmediatePropagation;
    return e.stopImmediatePropagation = () => {
      n.call(e), e._stopped = !0;
    }, t.map(
      (o) => (s) => !s._stopped && o && o(s)
    );
  } else
    return t;
}
const Ds = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // lowercase letter
e.charCodeAt(2) > 96 && e.charCodeAt(2) < 123, zl = (e, t, n, o, s, r) => {
  const i = s === "svg";
  t === "class" ? Ml(e, o, i) : t === "style" ? Hl(e, n, o) : qt(t) ? gn(t) || Bl(e, t, n, o, r) : (t[0] === "." ? (t = t.slice(1), !0) : t[0] === "^" ? (t = t.slice(1), !1) : Xl(e, t, o, i)) ? (Ns(e, t, o), !e.tagName.includes("-") && (t === "value" || t === "checked" || t === "selected") && Es(e, t, o, i, r, t !== "value")) : /* #11081 force set props for possible async custom element */ e._isVueCE && // #12408 check if it's declared prop or it's async custom element
  (Zl(e, t) || // @ts-expect-error _def is private
  e._def.__asyncLoader && (/[A-Z]/.test(t) || !G(o))) ? Ns(e, pe(t), o, r, t) : (t === "true-value" ? e._trueValue = o : t === "false-value" && (e._falseValue = o), Es(e, t, o, i));
};
function Xl(e, t, n, o) {
  if (o)
    return !!(t === "innerHTML" || t === "textContent" || t in e && Ds(t) && $(n));
  if (t === "spellcheck" || t === "draggable" || t === "translate" || t === "autocorrect" || t === "sandbox" && e.tagName === "IFRAME" || t === "form" || t === "list" && e.tagName === "INPUT" || t === "type" && e.tagName === "TEXTAREA")
    return !1;
  if (t === "width" || t === "height") {
    const s = e.tagName;
    if (s === "IMG" || s === "VIDEO" || s === "CANVAS" || s === "SOURCE")
      return !1;
  }
  return Ds(t) && G(n) ? !1 : t in e;
}
function Zl(e, t) {
  const n = (
    // @ts-expect-error _def is private
    e._def.props
  );
  if (!n)
    return !1;
  const o = pe(t);
  return Array.isArray(n) ? n.some((s) => pe(s) === o) : Object.keys(n).some((s) => pe(s) === o);
}
const Ql = /* @__PURE__ */ Y({ patchProp: zl }, Pl);
let ws;
function ef() {
  return ws || (ws = rl(Ql));
}
const tf = (...e) => {
  const t = ef().createApp(...e);
  process.env.NODE_ENV !== "production" && (of(t), sf(t));
  const { mount: n } = t;
  return t.mount = (o) => {
    const s = rf(o);
    if (!s) return;
    const r = t._component;
    !$(r) && !r.render && !r.template && (r.template = s.innerHTML), s.nodeType === 1 && (s.textContent = "");
    const i = n(s, !1, nf(s));
    return s instanceof Element && (s.removeAttribute("v-cloak"), s.setAttribute("data-v-app", "")), i;
  }, t;
};
function nf(e) {
  if (e instanceof SVGElement)
    return "svg";
  if (typeof MathMLElement == "function" && e instanceof MathMLElement)
    return "mathml";
}
function of(e) {
  Object.defineProperty(e.config, "isNativeTag", {
    value: (t) => ni(t) || oi(t) || si(t),
    writable: !1
  });
}
function sf(e) {
  {
    const t = e.config.isCustomElement;
    Object.defineProperty(e.config, "isCustomElement", {
      get() {
        return t;
      },
      set() {
        qe(
          "The `isCustomElement` config option is deprecated. Use `compilerOptions.isCustomElement` instead."
        );
      }
    });
    const n = e.config.compilerOptions, o = 'The `compilerOptions` config option is only respected when using a build of Vue.js that includes the runtime compiler (aka "full build"). Since you are using the runtime-only build, `compilerOptions` must be passed to `@vue/compiler-dom` in the build setup instead.\n- For vue-loader: pass it via vue-loader\'s `compilerOptions` loader option.\n- For vue-cli: see https://cli.vuejs.org/guide/webpack.html#modifying-options-of-a-loader\n- For vite: pass it via @vitejs/plugin-vue options. See https://github.com/vitejs/vite-plugin-vue/tree/main/packages/plugin-vue#example-for-passing-options-to-vuecompiler-sfc';
    Object.defineProperty(e.config, "compilerOptions", {
      get() {
        return qe(o), n;
      },
      set() {
        qe(o);
      }
    });
  }
}
function rf(e) {
  if (G(e)) {
    const t = document.querySelector(e);
    return process.env.NODE_ENV !== "production" && !t && qe(
      `Failed to mount app: mount target selector "${e}" returned null.`
    ), t;
  }
  return process.env.NODE_ENV !== "production" && window.ShadowRoot && e instanceof window.ShadowRoot && e.mode === "closed" && qe(
    'mounting on a ShadowRoot with `{mode: "closed"}` may lead to unpredictable bugs'
  ), e;
}
/**
* vue v3.5.30
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
function cf() {
  Tl();
}
process.env.NODE_ENV !== "production" && cf();
const lf = { class: "app" }, ff = { class: "app-main" }, uf = { class: "counter" }, af = {
  class: "counter-value",
  "data-testid": "count"
}, pf = /* @__PURE__ */ dc({
  __name: "App",
  setup(e) {
    const t = /* @__PURE__ */ Ti(0), n = window.__FRAN_API__;
    function o() {
      t.value++;
    }
    function s() {
      t.value--;
    }
    function r() {
      n == null || n.showNotification({
        title: "Example App",
        message: `Count is now ${t.value}`,
        type: "info"
      });
    }
    function i() {
      n == null || n.closeWindow();
    }
    return (c, f) => (ul(), dl("div", lf, [
      f[1] || (f[1] = se("header", { class: "app-header" }, [
        se("h1", null, "Example App"),
        se("p", { class: "app-description" }, "A Vue 3 app demonstrating fran-desktop integration")
      ], -1)),
      se("main", ff, [
        se("div", uf, [
          f[0] || (f[0] = se("h2", null, "Counter", -1)),
          se("div", af, Is(t.value), 1),
          se("div", { class: "counter-buttons" }, [
            se("button", {
              onClick: s,
              "data-testid": "decrement-btn"
            }, "−"),
            se("button", {
              onClick: o,
              "data-testid": "increment-btn"
            }, "+")
          ])
        ]),
        se("div", { class: "actions" }, [
          se("button", {
            onClick: r,
            class: "btn-secondary"
          }, "Send Notification"),
          se("button", {
            onClick: i,
            class: "btn-danger"
          }, "Close Window")
        ])
      ])
    ]));
  }
}), yt = "example-app", xs = `app-container-${yt}`, Vs = 1e4;
function df() {
  return new Promise((e, t) => {
    const n = Date.now(), o = () => {
      const s = document.getElementById(xs);
      if (s) {
        e(s);
        return;
      }
      if (Date.now() - n >= Vs) {
        t(
          new Error(`[${yt}] Container #${xs} not found after ${Vs}ms`)
        );
        return;
      }
      setTimeout(o, 100);
    };
    o();
  });
}
const rn = {
  log: (...e) => console.log(`[${yt}]`, ...e),
  warn: (...e) => console.warn(`[${yt}]`, ...e),
  error: (...e) => console.error(`[${yt}]`, ...e)
};
function hf() {
  df().then((e) => {
    const t = window.__FRAN_API__;
    t != null && t.registerAppInstance || rn.warn("__FRAN_API__ not available, app ready will be triggered by timeout");
    const n = tf(pf);
    n.mount(e), t != null && t.registerAppInstance ? (t.registerAppInstance(yt, n), rn.log("Vue app initialized and registered")) : rn.log("Vue app initialized (no API available)");
  }).catch((e) => {
    rn.error("Failed to initialize:", e);
  });
}
hf();
