

const G = (id, stops, more = 'cx="36%" cy="28%" r="78%"') => `<radialGradient id="${id}" ${more}>${stops.map(([o, c]) => `<stop offset="${o}%" stop-color="${c}"/>`).join('')}</radialGradient>`;
const L = (id, stops, more = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${more}>${stops.map(([o, c]) => `<stop offset="${o}%" stop-color="${c}"/>`).join('')}</linearGradient>`;

const ART = {
  apple: `<defs>${G('a', [[0, '#FF9A8A'], [38, '#EF3B36'], [78, '#C5161D'], [100, '#8E0B14']])}${L('l', [[0, '#8EDB4B'], [100, '#3B8F22']])}</defs>
    <path d="M70 43C60 31 31 30 22 54C12 82 34 122 54 122C62 122 65 118 70 118C75 118 78 122 86 122C106 122 128 82 118 54C109 30 80 31 70 43Z" fill="url(#a)"/>
    <path d="M52 41C60 49 80 49 88 41C80 45 60 45 52 41Z" fill="#7E0A12" opacity=".55"/>
    <path d="M70 46C69 34 72 24 79 16" fill="none" stroke="#6B3F1D" stroke-width="6" stroke-linecap="round"/>
    <path d="M76 30C84 14 104 12 114 20C106 34 90 38 76 30Z" fill="url(#l)"/><path d="M80 29C90 25 100 22 110 21" fill="none" stroke="#2F7A1B" stroke-width="2"/>
    <ellipse cx="42" cy="60" rx="9" ry="15" transform="rotate(24 42 60)" fill="#fff" opacity=".6"/>`,
  milk: `<defs>${L('f', [[0, '#FFFFFF'], [100, '#E3ECF4']])}${L('s', [[0, '#C9D8E6'], [100, '#A9BED1']])}${L('b', [[0, '#3FB2F2'], [100, '#1478C8']])}</defs>
    <path d="M36 44L88 44L88 126L36 126Z" fill="url(#f)"/><path d="M88 44L110 36L110 116L88 126Z" fill="url(#s)"/>
    <path d="M36 44L46 22L96 22L88 44Z" fill="#F4F8FB"/><path d="M96 22L110 36L88 44Z" fill="#B7CADB"/>
    <path d="M45 11L97 11L97 23L45 23Z" fill="url(#b)"/><path d="M45 17L97 17" stroke="#0E5C9E" stroke-width="1.5" opacity=".6"/>
    <path d="M36 60L88 60L88 98L36 98Z" fill="url(#b)"/><path d="M88 60L110 52L110 89L88 98Z" fill="#0F62A8"/>
    <text x="62" y="88" font-family="'Noto Sans KR','Malgun Gothic',sans-serif" font-weight="900" font-size="25" fill="#fff" text-anchor="middle">우유</text>
    <path d="M36 126L36 110C48 104 52 118 64 112C74 107 80 112 88 108L88 126Z" fill="#CFE6F7"/>`,
  bread: `<defs>${G('c', [[0, '#FFF6DC'], [70, '#FBE3AF'], [100, '#F1CB85']], 'cx="45%" cy="40%" r="70%"')}${L('k', [[0, '#D98B3A'], [45, '#B8651F'], [100, '#8F4712']])}</defs>
    <path d="M44 34C56 20 98 16 116 27C132 37 128 52 121 57L121 105C121 110 118 113 113 114L70 122Z" fill="url(#k)"/>
    <path d="M72 23C84 28 88 40 84 52M92 20C104 25 108 38 103 50" fill="none" stroke="#7D3C0E" stroke-width="3" opacity=".45" stroke-linecap="round"/>
    <path d="M22 62C10 54 12 32 34 30C44 24 62 24 70 31C90 33 92 54 82 62L82 114C82 120 78 123 73 123L31 123C26 123 22 120 22 114Z" fill="#C2702A"/>
    <path d="M28 60C17 53 21 38 36 37C46 31 60 31 68 38C83 39 86 53 76 60L76 111C76 115 74 117 70 117L34 117C30 117 28 115 28 111Z" fill="url(#c)"/>
    <g fill="#E3B66C" opacity=".7"><circle cx="42" cy="58" r="2.6"/><circle cx="60" cy="70" r="3"/><circle cx="44" cy="88" r="2.4"/><circle cx="62" cy="98" r="2.6"/><circle cx="56" cy="50" r="2"/></g>`,
  egg: `<defs>${G('e', [[0, '#FFF3E2'], [45, '#F2CFA6'], [85, '#D7A06C'], [100, '#B97F4B']])}${G('w', [[0, '#FFFFFF'], [55, '#FBEBD6'], [100, '#DDBD98']])}</defs>
    <path d="M70 18C88 18 100 46 100 64C100 82 87 93 70 93C53 93 40 82 40 64C40 46 52 18 70 18Z" fill="url(#w)"/>
    <path d="M42 50C60 50 72 76 72 94C72 112 59 123 42 123C25 123 12 112 12 94C12 76 24 50 42 50Z" fill="url(#e)"/>
    <path d="M98 50C116 50 128 76 128 94C128 112 115 123 98 123C81 123 68 112 68 94C68 76 80 50 98 50Z" fill="url(#e)"/>
    <g fill="#fff" opacity=".7"><ellipse cx="32" cy="76" rx="6" ry="11" transform="rotate(20 32 76)"/><ellipse cx="88" cy="76" rx="6" ry="11" transform="rotate(20 88 76)"/></g>`,
  broccoli: `<defs>${G('g', [[0, '#8BDB62'], [50, '#3F9E35'], [100, '#1E6A24']])}${L('t', [[0, '#8CC466'], [100, '#C8E6A4']])}</defs>
    <path d="M56 72C60 92 58 108 52 122C62 128 80 128 90 122C82 108 82 92 88 72Z" fill="url(#t)"/>
    <path d="M62 84C50 84 40 80 34 72M80 84C92 84 102 80 108 72" fill="none" stroke="#A7D582" stroke-width="12" stroke-linecap="round"/>
    <path d="M70 92L70 122" stroke="#8DBE63" stroke-width="3" opacity=".7"/>
    <g fill="url(#g)"><circle cx="30" cy="62" r="19"/><circle cx="110" cy="62" r="19"/><circle cx="42" cy="42" r="20"/><circle cx="98" cy="42" r="20"/><circle cx="70" cy="32" r="22"/><circle cx="54" cy="66" r="19"/><circle cx="87" cy="66" r="19"/><circle cx="70" cy="52" r="18"/></g>
    <g fill="#B4F08B" opacity=".75"><circle cx="62" cy="22" r="4"/><circle cx="74" cy="26" r="3"/><circle cx="35" cy="34" r="4"/><circle cx="45" cy="38" r="2.6"/><circle cx="92" cy="34" r="4"/><circle cx="24" cy="56" r="3.4"/><circle cx="104" cy="55" r="3.4"/><circle cx="50" cy="59" r="3.4"/><circle cx="82" cy="59" r="3.4"/><circle cx="67" cy="46" r="3"/></g>`,
  fish: `<defs>${L('m', [[0, '#1F4E6B'], [40, '#3E86A6'], [56, '#A9CCD8'], [100, '#F4F8FA']])}${L('n', [[0, '#2B6482'], [100, '#7FAFC2']])}</defs>
    <path d="M112 68L134 42C131 58 131 80 134 98Z" fill="url(#n)"/>
    <path d="M52 48C58 36 74 34 82 46Z" fill="#2B6482"/><path d="M62 92C66 104 78 104 82 90Z" fill="#8DB7C7"/>
    <path d="M5 72C18 48 46 40 72 45C92 49 106 60 118 69C106 79 92 90 70 94C44 98 18 92 5 72Z" fill="url(#m)"/>
    <g fill="none" stroke="#12364C" stroke-width="3.6" stroke-linecap="round"><path d="M46 46C52 52 44 56 50 63"/><path d="M58 45C64 51 56 56 62 63"/><path d="M70 46C76 52 68 57 74 63"/><path d="M82 49C87 54 80 58 86 64"/><path d="M94 55C97 59 93 62 97 66"/></g>
    <path d="M34 50C42 62 42 80 34 91" fill="none" stroke="#2B6482" stroke-width="3" opacity=".7"/>
    <path d="M46 74C54 70 60 74 62 80C54 84 48 82 46 74Z" fill="#6FA3B8"/>
    <circle cx="22" cy="66" r="6.5" fill="#FDF3C4"/><circle cx="22" cy="66" r="3.8" fill="#0B1E2B"/><circle cx="20.6" cy="64.6" r="1.3" fill="#fff"/>
    <path d="M6 74C11 77 15 78 19 77" fill="none" stroke="#2B6482" stroke-width="2.4" stroke-linecap="round"/>`
};
const EDGE = '<filter id="edge" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="3.6" result="d"/><feGaussianBlur in="d" stdDeviation=".9" result="b"/><feComponentTransfer in="b" result="s"><feFuncA type="linear" slope="3" intercept="-.9"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="s" operator="in" result="w"/><feMerge><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
const uri = svg => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const CACHE = Object.fromEntries(Object.entries(ART).map(([id, a]) => [id, uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 2 144 132" width="432" height="396">${EDGE}<g filter="url(#edge)">${a}</g></svg>`)]));
export const goodsImg = (id, name) => `<img class="goods" src="${CACHE[id]}" alt="${name}" draggable="false">`;

const weave = Array.from({ length: 5 }, (_, r) => Array.from({ length: 15 }, (_, c) => `<rect x="${18 + c * 20 - (r % 2) * 10}" y="${106 + r * 19}" width="21" height="17" rx="7" fill="${(r + c) % 2 ? '#D99A4E' : '#C27F36'}"/>`).join('')).join('');
export const BASKET_BACK = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 210" width="640" height="420">
  <path d="M46 92C52 -14 268 -14 274 92" fill="none" stroke="#fff" stroke-width="25" stroke-linecap="round"/><path d="M46 92C52 -14 268 -14 274 92" fill="none" stroke="#8A4E1B" stroke-width="17" stroke-linecap="round"/><path d="M46 92C52 -14 268 -14 274 92" fill="none" stroke="#D99A4E" stroke-width="8" stroke-dasharray="13 8"/>
  <ellipse cx="160" cy="92" rx="152" ry="21" fill="#fff"/><ellipse cx="160" cy="92" rx="146" ry="17" fill="#6B3A12"/></svg>`);
export const BASKET_FRONT = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 210" width="640" height="420">
  <defs><clipPath id="c"><path d="M16 94C60 118 260 118 304 94L280 184C277 197 268 202 256 202L64 202C52 202 43 197 40 184Z"/></clipPath>${L('d', [[0, '#fff', ], [100, '#000']])}</defs>
  <path d="M12 90C60 114 260 114 308 90L285 186C281 202 271 207 257 207L63 207C49 207 39 202 35 186Z" fill="#fff"/>
  <g clip-path="url(#c)"><rect width="320" height="210" fill="#8A4E1B"/>${weave}<rect y="90" width="320" height="120" fill="url(#d)" opacity=".16"/></g>
  <path d="M14 92C60 117 260 117 306 92" fill="none" stroke="#8A4E1B" stroke-width="15" stroke-linecap="round"/><path d="M14 92C60 117 260 117 306 92" fill="none" stroke="#E3A95F" stroke-width="8" stroke-dasharray="14 7" stroke-linecap="round"/></svg>`);
