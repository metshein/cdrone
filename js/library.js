// The version of the codrone-edu library that the page uses, and whether PyPI has a newer one.
export const VERSION = "2.11"; // tested with this page; py/shim.py installs the same one

// Compares the numbers one by one, so that 2.9 is older than 2.11.
export function isNewer(version, than) {
  const [a, b] = [version, than].map((v) => v.split(".").map((part) => Number.parseInt(part, 10) || 0));
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

// Without internet or an answer only the used version is shown.
export async function versionText() {
  const used = `Teek codrone-edu ${VERSION}`;
  try {
    const response = await fetch("https://pypi.org/pypi/codrone-edu/json");
    const newest = (await response.json()).info.version;
    return isNewer(newest, VERSION) ? `${used} (uuem versioon ${newest} on väljas)` : used;
  } catch {
    return used;
  }
}
