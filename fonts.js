import manifest from '../fonts/manifest.json'
const urls = import.meta.glob('../fonts/*.woff2', { eager: true, query: '?url', import: 'default' })
const FALLBACK = '"Nirmala UI","Noto Sans","Segoe UI","Yu Gothic","Malgun Gothic","Microsoft YaHei","Leelawadee UI",serif'

/** Loads bundled subset fonts (if any) and returns stack(scriptKey) -> CSS font-family string. */
export async function loadFonts() {
  const fams = {}
  await Promise.all(manifest.map(async (m) => {
    const url = urls['../fonts/' + m.file]
    if (!url) return
    try {
      const face = new FontFace(m.family, `url(${url})`, { weight: '600', style: 'normal' })
      document.fonts.add(await face.load());
      (fams[m.key] ||= []).push(`"${m.family}"`)
    } catch { /* fall back to system fonts */ }
  }))
  return (key) => (fams[key] ? fams[key].join(',') + ',' : '') + FALLBACK
}
