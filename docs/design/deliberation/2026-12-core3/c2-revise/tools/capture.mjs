// C2 변형 낱장 목록을 만든다 → serve.mjs 로 캡처. 실행(저장소 루트): node <tools>/capture.mjs V1,V2,V3 > shots.json
const S = '/Users/hyunseok/Developer/mongmange-assets/deliberation/c2/sets';
const vs = (process.argv[2] || 'V1,V2,V3').split(',');
const out = [];
for (const v of vs) {
  for (const sc of ['dream', 'n7', 'n28', 'share', 'grief', 'griefhome']) out.push({ url: `t/compose2.html?v=${v}&sc=${sc}`, out: `${S}/${v}/${sc}.png`, sel: '#c', w: 600, dpr: 2 });
  for (let d = 1; d <= 7; d++) out.push({ url: `t/compose2.html?v=${v}&sc=strip&day=${d}`, out: `${S}/${v}/strip-${d}.png`, sel: '#c', w: 600, dpr: 2 });
}
console.log(JSON.stringify(out));
