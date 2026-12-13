export default { async fetch(request, env) { return new Response('ok uuid-set=' + !!(env && env.UUID)); } };
