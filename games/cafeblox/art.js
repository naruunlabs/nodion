// CAFEBLOX 그림. 그림은 sim/art 에서 구운 img/ 파일(좌표는 360×190 그림 기준)
(function () {
  const C = { coffee: '#3a2015', water: '#4db4d6', milk: '#fbf5ea', choco: '#8f4a22', berry: '#d93445' };
  const pic = (n, x, y, w, h) => `<image href="img/${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const who = {}; for (const [id, name] of [['granny', '치즈냥'], ['student', '토끼'], ['traveler', '곰'], ['painter', '너구리'], ['cat', '고양이'], ['dog', '강아지']]) who[id] = { name, svg: `<g class="m0">${pic('who_' + id, -42, -82, 84, 88)}</g><g class="m1">${pic('who_' + id + '_h', -42, -82, 84, 88)}</g>` };
  // 손님이 남기고 간 물건: [이름, 문장, 그림]
  const gifts = {
    granny: [['화분', '창가에 화분을 두고 갔어요', pic('cafe_pot', 128, 39, 38, 44)], ['뜨개 장식', '손수 뜬 장식을 창에 걸어 주었어요', pic('g_granny1', 36, 22, 72, 24)]],
    student: [['책 몇 권', '다 읽은 책을 꽂아 두고 갔어요', pic('g_student0', 218, 28, 48, 38)], ['전등', '밝으라고 전등을 달아 주었어요', pic('g_student1', 324, 28, 36, 48)]],
    traveler: [['엽서', '먼 바다의 엽서를 붙이고 갔어요', pic('g_traveler0', 172, 28, 42, 34)], ['지구본', '가 본 곳을 표시한 지구본을 두고 갔어요', pic('g_traveler1', 292, 26, 32, 38)]],
    painter: [['그림', '카페를 그린 그림을 걸어 주었어요', pic('g_painter0', 166, 56, 56, 46)], ['물감통', '붓이 꽂힌 물감통을 두고 갔어요', pic('g_painter1', 262, 22, 30, 42)]],
    cat: [['방석', '자기 자리라며 방석을 물고 왔어요', pic('g_cat0', 74, 82, 62, 24)], ['실뭉치', '실뭉치를 선물로 두고 갔어요', pic('g_cat1', 38, 74, 30, 26)]],
    dog: [['발도장 액자', '발도장을 찍은 액자를 걸어 주었어요', pic('g_dog0', 318, 80, 36, 42)]]
  };
  // 대결 선물: 네온 간판(빛은 굵기가 다른 선을 겹쳐 번지게)
  const NEON = (() => { const cup = 'M8 9h15v7a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6zM23 11h2a3 3 0 0 1 0 6h-2.500M12.500 5.500q-1.500-1.500 0-3M18 5.500q-1.500-1.500 0-3', txt = 'M45 9.500a6 6.500 0 1 0 0 9M52 21l5.500-14 5.500 14M54 16.500h7M69 21V7h8.500M69 14h7M92 7h-8.500v14H92M83.500 14h7';
    const glow = (d, c) => [[8, .10], [5, .22], [2.600, .95]].map(([w, o]) => `<path d="${d}" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`).join('') + `<path d="${d}" stroke="#fff" stroke-width=".9" opacity=".95"/>`;
    return `<g class="gift" data-g="neon" transform="translate(136 -13)"><path d="M14-14v14M88-14v14" stroke="#3a2015" stroke-width="1.200"/><rect width="102" height="29" rx="7" fill="#2b1a22"/><rect x=".7" y=".7" width="100.600" height="27.600" rx="6.400" fill="none" stroke="#ffffff30"/><g fill="none" stroke-linecap="round" stroke-linejoin="round">${glow(cup, '#ffb84d')}${glow(txt, '#ff5f9e')}</g></g>`; })();
  window.CafeArt = { neon: NEON, C, who, gifts, bg: i => `url(img/t_${i}.webp) center/cover`, tex: i => `img/t_${i}.webp`,
    room: (got, night, wall = 0) => `<svg x="0" y="-27" width="360" height="28" viewBox="0 0 360 12" preserveAspectRatio="none"><image href="img/${wall||night?'room'+wall+(night?'n':''):'cafe'}.jpg" width="360" height="190" preserveAspectRatio="none"/></svg><image href="img/${wall||night?'room'+wall+(night?'n':''):'cafe'}.jpg" width="360" height="190" preserveAspectRatio="none"/><g>${Object.entries(got).map(([w, n]) => gifts[w].slice(0, n).map((x, i) => `<g class="gift" data-g="${w}${i}">${x[2]}</g>`).join('')).join('')}</g>`,
    counter: '<rect y="143" width="360" height="64" fill="#efb772"/><rect y="143" width="360" height="5" fill="#ffe0a3"/>' };
  for (const f of ['cafe_pot.webp', ...Object.keys(who).flatMap(i => [`who_${i}.webp`, `who_${i}_h.webp`]), ...Object.keys(C).map(i => `t_${i}.webp`)]) new Image().src = 'img/' + f;
})();
