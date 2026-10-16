// created by Lakshit Desai
function validateScreenDefinitions(screens) {
  const names = new Set(),
    paths = new Set();
  for (const screen of screens) {
    const path = screen.path || screen.name?.toLowerCase();
    if (
      !/^[A-Za-z][A-Za-z0-9_]*$/.test(screen.name || '') ||
      names.has(screen.name)
    )
      throw new Error('Screen names must be unique valid identifiers');
    if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/.test(path || '') || paths.has(path))
      throw new Error('Screen link paths must be unique static paths');
    if (
      screen.access &&
      !['public', 'guest', 'authenticated'].includes(screen.access)
    )
      throw new Error(`Invalid screen access: ${screen.access}`);
    if (
      screen.params &&
      (!Array.isArray(screen.params) ||
        screen.params.some(name => typeof name !== 'string'))
    )
      throw new Error(`Invalid screen parameters: ${screen.name}`);
    names.add(screen.name);
    paths.add(path);
  }
}
function getAvailableScreens(
  screens,
  { enabled = false, authenticated = false } = {},
) {
  return screens.filter(
    screen =>
      !screen.access ||
      screen.access === 'public' ||
      (enabled &&
        (screen.access === 'authenticated' ? authenticated : !authenticated)),
  );
}
function validateRoute(name, params, screens = []) {
  const screen = screens.find(item => item.name === name);
  if (!screen) throw new Error(`Unknown route: ${name}`);
  if (
    params !== undefined &&
    (params === null || typeof params !== 'object' || Array.isArray(params))
  )
    throw new Error(`Route ${name} requires a parameter object`);
  if (
    params &&
    Object.keys(params).some(key => !(screen.params || []).includes(key))
  )
    throw new Error(`Route ${name} received an undeclared parameter`);
  return { name, params };
}
function validateLink(url, config, screens = []) {
  try {
    const parsed = new URL(url);
    const custom = parsed.protocol === config.scheme + ':';
    const trusted =
      parsed.protocol === 'https:' &&
      config.universalLinks.includes(parsed.hostname);
    if (
      (!custom && !trusted) ||
      parsed.username ||
      parsed.password ||
      parsed.port ||
      parsed.search ||
      parsed.hash
    )
      return null;
    const route = custom
      ? parsed.hostname + parsed.pathname
      : parsed.pathname.replace(/^\//, '');
    return (
      screens.find(
        screen =>
          (screen.path || screen.name.toLowerCase()) ===
          route.replace(/\/$/, ''),
      )?.name || null
    );
  } catch {
    return null;
  }
}
module.exports = {
  validateScreenDefinitions,
  getAvailableScreens,
  validateRoute,
  validateLink,
};
