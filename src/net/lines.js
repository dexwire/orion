// Lines from browser to browser (WebRTC). The database only passes on the two letters that are needed to find each other. STUN servers tell a browser its own address, and see nothing of the game.
const STUN = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], GATHER = 2500, GRACE = 250, FRESH = 12000; // GRACE: once the address as others see it is known, the rest hardly matters, and a server that does not answer is not waited for

/** post(page, letter): gives a letter to the database, for one browser. */
export function createLines(post) {
  const waiting = new Map(), held = new Map(); let welcome = () => null;
  const raw = (data) => (typeof data === 'string' ? new Uint8Array(0) : new Uint8Array(data)); // text comes only from older versions of the game
  const gathered = (pc) => new Promise((ok) => { const end = () => { clearTimeout(t); ok(); }, t = setTimeout(end, GATHER); if (pc.iceGatheringState === 'complete') end(); else pc.addEventListener('icecandidate', (e) => { if (e.candidate?.type === 'srflx') setTimeout(end, GRACE); }); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') end(); }); });
  const wire = (pc, ch) => ({ send: (bytes) => { if (ch.readyState === 'open') ch.send(bytes); }, busy: () => ch.bufferedAmount, close: () => { ch.onclose = null; pc.onconnectionstatechange = null; ch.close(); pc.close(); } });
  const watch = (pc, ch, lost) => { let over = false; const end = () => { if (!over) { over = true; pc.close(); lost(); } }; ch.onclose = end; pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) end(); }; };
  async function answer(from, letter) {
    const pc = new RTCPeerConnection({ iceServers: STUN }); setTimeout(() => { if (pc.connectionState !== 'connected') pc.close(); }, 20000);
    pc.ondatachannel = ({ channel: ch }) => { ch.binaryType = 'arraybuffer'; const open = () => { const on = welcome(from.account, wire(pc, ch)); if (!on) return pc.close(); watch(pc, ch, on.lost); ch.onmessage = (e) => on.got(raw(e.data)); }; if (ch.readyState === 'open') open(); else ch.onopen = open; };
    await pc.setRemoteDescription({ type: 'offer', sdp: letter.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); await post(from.page, { n: letter.n, type: 'answer', sdp: pc.localDescription.sdp });
  }
  return {
    /** take(account, wire): see welcome in live.js. */
    serve(take) { welcome = take; },
    async dial(to, got, lost) {
      const pc = new RTCPeerConnection({ iceServers: STUN }), ch = pc.createDataChannel('live'), n = Math.random().toString(36).slice(2, 12); ch.binaryType = 'arraybuffer'; ch.onmessage = (e) => got(raw(e.data)); let over = false;
      const end = () => { waiting.delete(n); if (!over) { over = true; pc.close(); } }, t = setTimeout(() => { if (ch.readyState !== 'open') end(); }, FRESH);
      try { await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); waiting.set(n, (letter) => pc.setRemoteDescription({ type: 'answer', sdp: letter.sdp }).catch((e) => console.warn(e))); await post(to.page, { n, type: 'offer', sdp: pc.localDescription.sdp }); } catch (e) { clearTimeout(t); end(); throw e; }
      watch(pc, ch, () => { clearTimeout(t); waiting.delete(n); lost(); }); return wire(pc, ch);
    },
    /** A letter has come. from: { account, page }, as the database says. ready(): whether offers can be taken already. */
    letter(from, text, ready) {
      let l; try { l = JSON.parse(text); } catch { return; } if (l?.type === 'answer') { waiting.get(l.n)?.(l); waiting.delete(l.n); return; }
      if (l?.type !== 'offer' || typeof l.sdp !== 'string') return; const go = () => answer(from, l).catch((e) => console.warn('Could not answer another player.', e)); if (ready()) return go();
      const until = Date.now() + FRESH, t = setInterval(() => { if (ready()) { clearInterval(t); go(); } else if (Date.now() > until) clearInterval(t); }, 200); held.set(l.n, t); // the one who kept the world may just have left
    },
    close() { for (const t of held.values()) clearInterval(t); held.clear(); waiting.clear(); },
  };
}
