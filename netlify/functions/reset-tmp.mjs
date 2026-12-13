import { getStore } from "@netlify/blobs";
export default async req => {
  const u = new URL(req.url);
  if (u.searchParams.get("t") !== "5b0a52439202a62e5eeb8eddbd876c0e") return new Response("no", {status:403});
  await getStore({name:"liubai",consistency:"strong"}).setJSON("meta:v1", {pass:"noel-d5c690"});
  return new Response("ok");
};
