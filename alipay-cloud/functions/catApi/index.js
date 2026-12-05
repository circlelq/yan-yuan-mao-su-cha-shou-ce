const cloud = require("@alipay/faas-server-sdk");

const db = cloud.database();
const CAT = "SCCAPKU";
const ADMIN = "SCCAPKUAdministrator";
const VISITOR = "NewPeople";
const PAGE_SIZE = 100;
const MAX_PAGES = 50;
const WECHAT_APP_ID = (process.env && process.env.WECHAT_APP_ID) || "";
const WECHAT_APP_SECRET = (process.env && process.env.WECHAT_APP_SECRET) || "";
const CAT_FIELDS = [
  "name",
  "addPhotoNumber",
  "nickName",
  "audioNumber",
  "furColor",
  "classification",
  "gender",
  "isAdoption",
  "status",
  "isSterilization",
  "sterilizationTime",
  "character",
  "firstSightingTime",
  "firstSightingLocation",
  "appearance",
  "missingTime",
  "relationship",
  "moreInformation",
  "notes",
  "deliveryTime",
  "deathTime",
  "deathReason",
  "location",
  "birthTime",
  "relatedCats",
];
const SORT_FIELDS = {
  isAdoption: "isAdoption",
  deliveryTime: "deliveryTime",
  missingTime: "missingTime",
  deathTime: "deathTime",
  lastEditTime: "lastEditTime",
};

exports.main = async (event = {}) => {
  const req = parseEvent(event);

  try {
    switch (String(req.action || "")) {
      case "list":
        return ok({ items: await listCats(req) });
      case "detail":
        return ok({ items: await byId(req.id) });
      case "byName":
        return ok({ items: await byName(req.name) });
      case "search":
        return ok({ items: await search(req.keyword) });
      case "recordVisit":
        return await recordVisit(req);
      case "checkAdmin": {
        const openid = await getOpenId(req.code);
        const admin = await findAdmin(openid);
        return ok({
          openid,
          isAdmin: Boolean(admin),
          name: admin ? admin.name : "",
        });
      }
      case "createCat":
        return await createCat(req);
      case "updateCat":
        return await updateCat(req);
      case "deleteCat":
        return await deleteCat(req);
      default:
        return fail("BAD_REQUEST", "未知 action");
    }
  } catch (err) {
    console.error("catApi 失败", err);
    return fail(
      (err && err.code) || "DB_ERROR",
      String((err && err.message) || err).slice(0, 200),
    );
  }
};

async function listCats(req) {
  const where = {};
  if (req.status) where.status = String(req.status);
  if (req.classification) where.classification = String(req.classification);

  const skip = integerInRange(req.skip, 0, 100000, 0);
  const limit = integerInRange(req.limit, 1, PAGE_SIZE, 20);
  const sortField = SORT_FIELDS[req.sortField] || "isAdoption";
  const order = req.order === "asc" ? "asc" : "desc";
  const res = await db
    .collection(CAT)
    .where(where)
    .orderBy(sortField, order)
    .skip(skip)
    .limit(limit)
    .get();
  return rowsOf(res);
}

async function byId(id) {
  if (!id) return [];
  const core = idCore(id);

  try {
    const hit = rowsOf(await db.collection(CAT).doc(String(id)).get()).filter(
      (row) => idCore(row && row._id) === core,
    );
    if (hit.length) return hit.slice(0, 1);
  } catch (err) {
    console.info("按 doc 查询失败，改用字段查询", err);
  }

  try {
    const hit = rowsOf(
      await db
        .collection(CAT)
        .where({ _id: String(id) })
        .limit(1)
        .get(),
    ).filter((row) => idCore(row && row._id) === core);
    if (hit.length) return hit.slice(0, 1);
  } catch (err) {
    console.info("按 _id 字段查询失败，改用全量匹配", err);
  }

  return (await listAll())
    .filter((row) => idCore(row && row._id) === core)
    .slice(0, 1);
}

async function listAll() {
  const all = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const rows = rowsOf(
      await db
        .collection(CAT)
        .orderBy("_id", "asc")
        .skip(page * PAGE_SIZE)
        .limit(PAGE_SIZE)
        .get(),
    );
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return all;
}

async function byName(name) {
  if (!name) return [];
  return rowsOf(
    await db
      .collection(CAT)
      .where({ name: String(name) })
      .limit(1)
      .get(),
  );
}

async function search(keyword) {
  const kw = String(keyword || "")
    .trim()
    .slice(0, 30);
  if (!kw) return [];
  const pattern = kw.split("").map(escapeRegExp).join(")(.*)(");
  const res = await db
    .collection(CAT)
    .where({
      name: db.RegExp({ regexp: `(.*)(${pattern})(.*)`, options: "i" }),
    })
    .orderBy("lastEditTime", "desc")
    .limit(PAGE_SIZE)
    .get();
  return rowsOf(res);
}

async function recordVisit(req) {
  const visitorId = String(req.visitorId || "");
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(visitorId)) {
    return fail("BAD_REQUEST", "visitorId 不合法");
  }
  await db.collection(VISITOR).add({
    data: { visitorId, time: new Date().toISOString() },
  });
  return ok({ recorded: true });
}

async function createCat(req) {
  const admin = await requireAdmin(req.code);
  if (!admin) return fail("FORBIDDEN", "没有编辑权限");
  const cat = cleanCat(req.cat);
  if (!cat.name) return fail("BAD_REQUEST", "猫咪名字不能为空");

  await db.collection(CAT).add({
    data: withEditInfo(cat, admin),
  });
  return ok({ created: true });
}

async function updateCat(req) {
  const admin = await requireAdmin(req.code);
  if (!admin) return fail("FORBIDDEN", "没有编辑权限");
  const cat = cleanCat(req.cat);
  if (!cat.name) return fail("BAD_REQUEST", "猫咪名字不能为空");
  const existing = await byId(req.id);
  if (!existing.length) return fail("NOT_FOUND", "没有找到这只猫");

  const res = await db
    .collection(CAT)
    .doc(String(req.id))
    .update({
      data: withEditInfo(cat, admin),
    });
  if (updateCount(res) === 0) return fail("DB_ERROR", "更新失败：没有命中记录");
  return ok({ updated: true });
}

async function deleteCat(req) {
  const admin = await requireAdmin(req.code);
  if (!admin) return fail("FORBIDDEN", "没有编辑权限");
  const existing = await byId(req.id);
  if (!existing.length) return fail("NOT_FOUND", "没有找到这只猫");

  const res = await db.collection(CAT).doc(String(req.id)).remove();
  const deleted = res && (res.count != null ? res.count : res.deleted);
  if (deleted === 0) return fail("DB_ERROR", "删除失败：没有命中记录");
  return ok({ deleted: true });
}

function cleanCat(input) {
  const cat = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return cat;
  for (const key of CAT_FIELDS) {
    const value = input[key];
    if (
      ["string", "number", "boolean"].includes(typeof value) ||
      value === null
    ) {
      cat[key] = value;
    }
  }
  return cat;
}

function withEditInfo(cat, admin) {
  return {
    ...cat,
    lastEditTime: new Date().toISOString(),
    lastEditAdministrator: admin.name,
  };
}

async function getOpenId(code) {
  if (!WECHAT_APP_ID || !WECHAT_APP_SECRET) {
    throw Object.assign(
      new Error("云函数未配置 WECHAT_APP_ID 或 WECHAT_APP_SECRET"),
      {
        code: "AUTH_CONFIG",
      },
    );
  }
  if (typeof code !== "string" || !code.trim()) {
    throw Object.assign(new Error("微信登录 code 不能为空"), {
      code: "AUTH_FAILED",
    });
  }

  const query = new URLSearchParams({
    appid: WECHAT_APP_ID,
    secret: WECHAT_APP_SECRET,
    js_code: code,
    grant_type: "authorization_code",
  });
  const response = await fetch(
    `https://api.weixin.qq.com/sns/jscode2session?${query}`,
  );
  if (!response.ok) {
    throw Object.assign(new Error("微信身份服务请求失败"), {
      code: "AUTH_FAILED",
    });
  }
  const result = await response.json();
  if (!result.openid) {
    throw Object.assign(
      new Error(result.errmsg || "微信登录 code 无效或已过期"),
      {
        code: "AUTH_FAILED",
      },
    );
  }
  return result.openid;
}

async function findAdmin(openid) {
  const rows = rowsOf(
    await db.collection(ADMIN).where({ openid }).limit(1).get(),
  );
  const admin = rows[0];
  return admin && admin.enabled !== false ? admin : null;
}

async function requireAdmin(code) {
  return findAdmin(await getOpenId(code));
}

function updateCount(res) {
  return (
    res &&
    (res.count != null
      ? res.count
      : res.updated != null
        ? res.updated
        : res.stats && res.stats.updated)
  );
}

function integerInRange(value, min, max, fallback) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max
    ? number
    : fallback;
}

function rowsOf(res) {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.data)) return res.data;
  if (res && res.data && typeof res.data === "object") return [res.data];
  if (res && typeof res === "object") return [res];
  return [];
}

function idCore(value) {
  if (value == null) return "";
  if (typeof value === "object") {
    return value.$oid ? String(value.$oid).toLowerCase() : "";
  }
  const string = String(value);
  const match = string.match(/[0-9a-f]{24}/i);
  return (match ? match[0] : string).toLowerCase();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseEvent(event) {
  if (!event) return {};
  if (typeof event.body === "string") {
    try {
      return JSON.parse(event.body) || {};
    } catch (err) {
      return {};
    }
  }
  if (event.body && typeof event.body === "object") return event.body;
  return event;
}

function ok(data) {
  return { success: true, ...data };
}

function fail(code, message) {
  return { success: false, code, message };
}
