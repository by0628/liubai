/* NOEL 圣诞树后端（Netlify Functions 版）
   存储：Netlify Blobs store「noel-tree」；口令复用留白 meta（store「liubai」）。
   接口（经 netlify.toml 重定向 /noel-api/*）：
     GET    /noel-api/list          公开：条目列表
     GET    /noel-api/photo/<id>    公开：照片文件
     POST   /noel-api/photo         口令：{ dataUrl } 上传照片
     POST   /noel-api/text          口令：{ text } 上传文字
     DELETE /noel-api/entry/<id>    口令：删除条目
*/
import { getStore } from "@netlify/blobs";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Author-Pass"
};
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json", ...CORS } });

export default async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const store = getStore({ name: "noel-tree", consistency: "strong" });
  const path = new URL(req.url).pathname;

  const loadEntries = async () => (await store.get("entries:v1", { type: "json" })) || [];
  const saveEntries = e => store.setJSON("entries:v1", e);
  const checkPass = async () => {
    const m = await getStore({ name: "liubai", consistency: "strong" }).get("meta:v1", { type: "json" });
    return m && m.pass && req.headers.get("X-Author-Pass") === m.pass;
  };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  try {
    if (path.endsWith("/list") && req.method === "GET") {
      const entries = (await loadEntries()).slice().sort((a, b) => a.ts - b.ts);
      return json({ entries });
    }

    const photoGet = path.match(/\/photo\/([^/]+)$/);
    if (photoGet && req.method === "GET") {
      const buf = await store.get("photo:" + decodeURIComponent(photoGet[1]), { type: "arrayBuffer" });
      if (!buf) return json({ error: "没找到这张照片" }, 404);
      return new Response(buf, {
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", ...CORS }
      });
    }

    if (path.endsWith("/photo") && req.method === "POST") {
      if (!await checkPass()) return json({ error: "口令不对" }, 401);
      const b = await req.json().catch(() => ({}));
      const m = String(b.dataUrl || "").match(/^data:image\/(?:jpeg|png|webp);base64,(.+)$/);
      if (!m) return json({ error: "图片格式不对" }, 400);
      const buf = Buffer.from(m[1], "base64");
      if (buf.length > 4 * 1024 * 1024) return json({ error: "图片太大了（上限 4MB）" }, 413);
      const id = newId();
      await store.set("photo:" + id, buf);
      const entry = { id, type: "photo", text: String(b.text || "").trim().slice(0, 200), ts: Date.now() };
      const entries = await loadEntries();
      entries.push(entry);
      await saveEntries(entries);
      return json({ entry });
    }

    if (path.endsWith("/text") && req.method === "POST") {
      if (!await checkPass()) return json({ error: "口令不对" }, 401);
      const b = await req.json().catch(() => ({}));
      const text = String(b.text || "").trim().slice(0, 500);
      if (!text) return json({ error: "内容是空的" }, 400);
      const entry = { id: newId(), type: "text", text, ts: Date.now() };
      const entries = await loadEntries();
      entries.push(entry);
      await saveEntries(entries);
      return json({ entry });
    }

    const del = path.match(/\/entry\/([^/]+)$/);
    if (del && req.method === "DELETE") {
      if (!await checkPass()) return json({ error: "口令不对" }, 401);
      const id = decodeURIComponent(del[1]);
      await saveEntries((await loadEntries()).filter(e => e.id !== id));
      await store.delete("photo:" + id).catch(() => {});
      return json({ ok: true });
    }

    return json({ error: "not found" }, 404);
  } catch (e) {
    return json({ error: String(e && e.message || e) }, 500);
  }
};
