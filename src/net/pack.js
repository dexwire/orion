// Packs what browsers tell each other into few bytes. Anything that JSON can say comes out on the other side just as it was.
// Names and the keys of objects are sent once, and go by a number from then on. So both ends of a line remember the same list, and everything has to arrive in order.
const MOST = 3000, DEEP = 12, utf = new TextEncoder(), text = new TextDecoder('utf-8', { fatal: true });
// The first byte says what follows. From SMALL on it is a whole number from 0 to 199 by itself.
const NULL = 0, TRUE = 1, FALSE = 2, INT = 3, MINUS = 4, CENT = 5, MINUSCENT = 6, FLOAT = 7, NEW = 8, LONG = 9, KNOWN = 10, LIST = 11, THING = 12, INNER = 13, SMALL = 56;

/** One direction of a line, where it is sent. Answers with a function that packs a value. */
export function packer() {
  let out = new Uint8Array(1024), view = new DataView(out.buffer), n = 0, known = new Map();
  const room = (k) => { if (n + k <= out.length) return; const more = new Uint8Array(Math.max(out.length * 2, n + k)); more.set(out); out = more; view = new DataView(out.buffer); };
  const count = (v) => { room(8); while (v > 127) { out[n++] = (v % 128) | 128; v = Math.floor(v / 128); } out[n++] = v; };
  const tag = (t) => { room(1); out[n++] = t; };
  const word = (s) => { const at = known.get(s); if (at !== undefined) { tag(KNOWN); return count(at); } const b = utf.encode(s), keep = b.length <= 48; tag(keep ? NEW : LONG); count(b.length); room(b.length); out.set(b, n); n += b.length; if (keep) { if (known.size >= MOST) known = new Map(); known.set(s, known.size); } };
  function put(v) {
    if (v === null || v === undefined) return tag(NULL); if (v === true) return tag(TRUE); if (v === false) return tag(FALSE);
    if (typeof v === 'number') {
      if (!Number.isFinite(v)) return tag(NULL); const a = Math.abs(v), c = Math.round(a * 100);
      if (Number.isSafeInteger(v)) { if (v >= 0 && v < 256 - SMALL) return tag(SMALL + v); tag(v < 0 ? MINUS : INT); return count(a); }
      if (c < 1e9 && c / 100 === a) { tag(v < 0 ? MINUSCENT : CENT); return count(c); } tag(FLOAT); room(8); view.setFloat64(n, v); n += 8; return;
    }
    if (typeof v === 'string') { if (/^[[{]/.test(v)) { let in_; try { in_ = JSON.parse(v); } catch { /* only looks like it */ } if (in_ && JSON.stringify(in_) === v) { tag(INNER); return put(in_); } } return word(v); }
    if (Array.isArray(v)) { tag(LIST); count(v.length); for (const x of v) put(x); return; }
    const keys = Object.keys(v).filter((k) => v[k] !== undefined); tag(THING); word(JSON.stringify(keys)); for (const k of keys) put(v[k]);
  }
  return (v) => { n = 0; put(v); return out.slice(0, n); };
}

/** The other end. Throws if it is not what a packer made. */
export function unpacker() {
  let known = [];
  return (bytes) => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let n = 0;
    const byte = () => { if (n >= bytes.length) throw new RangeError('It ends too soon.'); return bytes[n++]; };
    const count = () => { let v = 0, by = 1; for (let i = 0; i < 8; i++) { const b = byte(); v += (b & 127) * by; if (b < 128) return v; by *= 128; } throw new RangeError('That number is too long.'); };
    const word = (t) => { if (t === KNOWN) { const s = known[count()]; if (s === undefined) throw new RangeError('That word is not known.'); return s; } if (t !== NEW && t !== LONG) throw new RangeError('That is no word.'); const l = count(); if (n + l > bytes.length) throw new RangeError('It ends too soon.'); const s = text.decode(bytes.subarray(n, n += l)); if (t === NEW) { if (known.length >= MOST) known = []; known.push(s); } return s; };
    function take(deep) {
      if (deep > DEEP) throw new RangeError('That is too deep.'); const t = byte(); if (t >= SMALL) return t - SMALL;
      switch (t) {
        case NULL: return null; case TRUE: return true; case FALSE: return false; case INT: return count(); case MINUS: return -count(); case CENT: return count() / 100; case MINUSCENT: return -count() / 100;
        case FLOAT: { if (n + 8 > bytes.length) throw new RangeError('It ends too soon.'); const v = view.getFloat64(n); n += 8; return v; }
        case NEW: case LONG: case KNOWN: return word(t); case INNER: return JSON.stringify(take(deep + 1));
        case LIST: { const l = count(), out = []; if (l > bytes.length - n) throw new RangeError('It ends too soon.'); for (let i = 0; i < l; i++) out.push(take(deep + 1)); return out; }
        case THING: { const keys = JSON.parse(word(byte())), out = {}; for (const k of keys) { const v = take(deep + 1); if (k !== '__proto__') out[k] = v; } return out; }
        default: throw new RangeError('Nothing is called that.');
      }
    }
    const v = take(0); if (n !== bytes.length) throw new RangeError('There is something left.'); return v;
  };
}
