import { alipayCall, wxLogin } from "./backend";

export async function fetchCats(options = {}) {
  const body = await alipayCall("list", options);
  return body.items || [];
}

export async function fetchCatById(id) {
  const body = await alipayCall("detail", { id });
  return (body.items || [])[0];
}

export async function fetchCatByName(name) {
  const body = await alipayCall("byName", { name });
  return (body.items || [])[0];
}

export async function searchCats(keyword) {
  const body = await alipayCall("search", { keyword });
  return body.items || [];
}

export async function createCat(cat) {
  return alipayCall("createCat", { cat, code: await wxLogin() });
}

export async function updateCat(id, cat) {
  return alipayCall("updateCat", { id, cat, code: await wxLogin() });
}

export async function deleteCat(id) {
  return alipayCall("deleteCat", { id, code: await wxLogin() });
}

export function recordVisit() {
  return alipayCall("recordVisit", { visitorId: getVisitorId() });
}

function getVisitorId() {
  const key = "catVisitorId";
  let visitorId = wx.getStorageSync(key);
  if (!visitorId) {
    const values = new Uint32Array(4);
    for (let i = 0; i < values.length; i++) {
      values[i] = Math.floor(Math.random() * 0xffffffff);
    }
    visitorId = Array.from(values, (value) =>
      value.toString(16).padStart(8, "0"),
    ).join("");
    wx.setStorageSync(key, visitorId);
  }
  return visitorId;
}
