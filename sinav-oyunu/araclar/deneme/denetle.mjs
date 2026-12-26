// Haritayı ve yamaları tarayıcısız kurar: sayılar, boş değer denetimi
import fs from 'fs'; const J = new URL('../../', import.meta.url), { Harita } = await import(J + 'js/harita.js'), W = JSON.parse(fs.readFileSync(new URL('dunya.json', J))); new Harita(W); const n = JSON.stringify(W.yama).match(/null|NaN/g)?.length || 0;
console.log(`ağaç ${W.trees.length} duran araç ${W.parked.length} bina ${W.bld.length} çizgi ${W.marks.length} duba ${W.posts.length}, boş değer ${n}`); process.exit(n ? 1 : 0);
