// The icon and the name inside the .exe, without needing Windows (or Wine) to build it.
const fs = require('fs'), path = require('path');
exports.default = async c => {
  if (c.electronPlatformName !== 'win32') return; const { NtExecutable, NtExecutableResource, Data, Resource } = await import('resedit'), f = path.join(c.appOutDir, c.packager.appInfo.productFilename + '.exe');
  const exe = NtExecutable.from(fs.readFileSync(f), { ignoreCert: true }), res = NtExecutableResource.from(exe), ico = Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'icon.ico'))), v = Resource.VersionInfo.fromEntries(res.entries)[0], [a, b, d] = c.packager.appInfo.version.split('.').map(Number);
  for (const g of Resource.IconGroupEntry.fromEntries(res.entries)) Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, ico.icons.map(i => i.data));
  if (v) { v.setFileVersion(a, b, d, 0, 1033); v.setProductVersion(a, b, d, 0, 1033); v.setStringValues({ lang: 1033, codepage: 1200 }, { ProductName: 'Daybreak', FileDescription: 'Daybreak', CompanyName: 'Daybreak', LegalCopyright: '', OriginalFilename: 'Daybreak.exe', InternalName: 'Daybreak' }); v.outputToResourceEntries(res.entries); }
  res.outputResource(exe); fs.writeFileSync(f, Buffer.from(exe.generate()));
};
