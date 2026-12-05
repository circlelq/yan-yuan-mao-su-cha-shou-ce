import { alipayCall, wxLogin } from "./backend";

export async function checkAdmin() {
  const code = await wxLogin();
  const body = await alipayCall("checkAdmin", { code });
  const app = getApp();
  app.globalData.isAdministrator = body.isAdmin;
  app.globalData.Administrator = body.name || undefined;
  return body;
}
