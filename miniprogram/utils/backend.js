export const ALIPAY_API_URL = "";

export function wxLogin() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        if (res.code) {
          resolve(res.code);
        } else {
          reject(new Error(res.errMsg || "微信登录失败"));
        }
      },
      fail: (err) => reject(new Error((err && err.errMsg) || "微信登录失败")),
    });
  });
}

export function alipayCall(action, params = {}) {
  if (!ALIPAY_API_URL) {
    return Promise.reject(
      new Error("请先在 utils/backend.js 配置 ALIPAY_API_URL"),
    );
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: ALIPAY_API_URL,
      method: "POST",
      header: { "content-type": "application/json" },
      data: { action, ...params },
      timeout: 15000,
      success: (res) => {
        if (res.statusCode >= 400) {
          reject(new Error(`云函数网关返回 ${res.statusCode}`));
          return;
        }
        const body = unwrap(res.data);
        if (!body.success) {
          const error = new Error(body.message || "云函数调用失败");
          error.code = body.code;
          reject(error);
          return;
        }
        resolve(body);
      },
      fail: (err) => {
        reject(new Error((err && err.errMsg) || "请求失败"));
      },
    });
  });
}

function unwrap(value) {
  let body = value;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (err) {
      return {};
    }
  }

  for (let i = 0; i < 3; i++) {
    if (!body || typeof body !== "object") break;
    if ("success" in body) break;
    if (body.result && typeof body.result === "object") {
      body = body.result;
      continue;
    }
    if (body.data && typeof body.data === "object") {
      body = body.data;
      continue;
    }
    if (body.body && typeof body.body === "object") {
      body = body.body;
      continue;
    }
    break;
  }
  return body && typeof body === "object" ? body : {};
}
