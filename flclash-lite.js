// FlClash 国内分流覆写：国内直连细化 / 国外走节点
function main(config) {
  const proxies = (config.proxies || []).map(p => p.name);
  if (!proxies.length) return config;

  config.mode = "rule";
  config.ipv6 = false;

  const rs = (name, behavior, url) => ({
    type: "http", behavior, format: "mrs", interval: 86400,
    url, path: "./ruleset/" + name + ".mrs"
  });
  const geo = (kind, name) =>
    "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geo/" + kind + "/" + name + ".mrs";

  config.dns = {
    enable: true,
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": ["*.lan", "*.local", "+.msftconnecttest.com", "+.srv.nintendo.net"],
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    nameserver: ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"],
    "nameserver-policy": {
      "geosite:cn,apple-cn,microsoft-cn,games-cn": [
        "https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"],
      "geosite:geolocation-!cn": [
        "https://1.1.1.1/dns-query", "https://8.8.8.8/dns-query"]
    }
  };

  config["proxy-groups"] = [
    { name: "节点选择", type: "select", proxies: ["自动选择", ...proxies] },
    { name: "自动选择", type: "url-test", proxies: proxies,
      url: "https://www.gstatic.com/generate_204", interval: 300, tolerance: 50 },
    { name: "国内直连", type: "select", proxies: ["DIRECT", "节点选择"] }
  ];

  config["rule-providers"] = {
    private:     rs("private", "ipcidr", geo("geoip", "private")),
    "apple-cn":     rs("apple-cn", "domain", geo("geosite", "apple-cn")),
    "microsoft-cn": rs("microsoft-cn", "domain", geo("geosite", "microsoft-cn")),
    "games-cn":     rs("games-cn", "domain", geo("geosite", "games-cn")),
    cn:          rs("cn", "domain", geo("geosite", "cn")),
    cnip:        rs("cnip", "ipcidr", geo("geoip", "cn"))
  };

  config.rules = [
    "RULE-SET,private,DIRECT,no-resolve",
    "RULE-SET,apple-cn,国内直连",
    "RULE-SET,microsoft-cn,国内直连",
    "RULE-SET,games-cn,国内直连",
    "RULE-SET,cn,国内直连",
    "RULE-SET,cnip,国内直连",
    "MATCH,节点选择"
  ];

  return config;
}
