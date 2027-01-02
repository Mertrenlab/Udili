importScripts('udili.js');
onmessage = (e) => {
  const { g, w, h, id } = e.data;
  let r = null;
  try {
    r = UDili.coz(new Uint8Array(g), w, h);
  } catch (x) {}
  postMessage({ id, r });
};
