// FlClash 极简覆写：国内直连 / 国外代理，就两组
function main(config) {
  const proxies = (config.proxies || []).map(p => p.name);
  if (!proxies.length) return config;

  config.mode = "rule";
  config.ipv6 = false;

  config.dns = {
    enable: true,
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter": ["*.lan", "*.local", "+.msftconnecttest.com"],
    "default-nameserver": ["223.5.5.5", "119.29.29.29"],
    nameserver: ["https://dns.alidns.com/dns-query", "https://doh.pub/dns-query"],
    "nameserver-policy": {
      "geosite:geolocation-!cn": ["https://1.1.1.1/dns-query", "https://8.8.8.8/dns-query"]
    }
  };

  config["proxy-groups"] = [
    { name: "节点选择", type: "select", proxies: ["自动选择", ...proxies] },
    { name: "自动选择", type: "url-test", proxies: proxies,
      url: "https://www.gstatic.com/generate_204", interval: 300, tolerance: 50 }
  ];

  config["rule-providers"] = {
    cn: { type: "http", behavior: "domain", format: "mrs", interval: 86400,
      url: "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geo/geosite/cn.mrs",
      path: "./ruleset/cn.mrs" },
    private: { type: "http", behavior: "ipcidr", format: "mrs", interval: 86400,
      url: "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geo/geoip/private.mrs",
      path: "./ruleset/private.mrs" },
    cnip: { type: "http", behavior: "ipcidr", format: "mrs", interval: 86400,
      url: "https://fastly.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geo/geoip/cn.mrs",
      path: "./ruleset/cnip.mrs" }
  };

  config.rules = [
    "RULE-SET,private,DIRECT,no-resolve",
    "RULE-SET,cn,DIRECT",
    "RULE-SET,cnip,DIRECT",
    "MATCH,节点选择"
  ];

  return config;
}
